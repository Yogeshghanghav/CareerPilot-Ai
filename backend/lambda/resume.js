const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');

const s3 = new AWS.S3();
const dynamoDB = new AWS.DynamoDB.DocumentClient();

const BUCKET_NAME = process.env.RESUME_BUCKET || 'careerpilot-resumes';
const USERS_TABLE = process.env.USERS_TABLE || 'CareerPilot-Users';
const URL_EXPIRY = 3600; 

const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'OPTIONS,POST,GET,DELETE',
};

const response = (statusCode, body) => ({
  statusCode,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const getUserId = (event) => event.requestContext?.authorizer?.userId;

const getUploadUrl = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const { fileName, fileType } = JSON.parse(event.body || '{}');

    if (!fileName) return response(400, { error: 'File name is required.' });
    if (fileType !== 'application/pdf') {
      return response(400, { error: 'Only PDF files are accepted.' });
    }

    const ext = fileName.split('.').pop().toLowerCase();
    if (ext !== 'pdf') return response(400, { error: 'Only .pdf files are accepted.' });

    const key = `resumes/${userId}/${uuidv4()}.pdf`;

    const uploadUrl = await s3.getSignedUrlPromise('putObject', {
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: 'application/pdf',
      Expires: 300, 
      Metadata: { userId, originalName: encodeURIComponent(fileName) },
    });

    const publicUrl = `https://${BUCKET_NAME}.s3.amazonaws.com/${key}`;

    return response(200, {
      uploadUrl,
      key,
      publicUrl,
    });
  } catch (err) {
    console.error('Get upload URL error:', err);
    return response(500, { error: 'Failed to generate upload URL.' });
  }
};

const confirmUpload = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const { key } = JSON.parse(event.body || '{}');
    if (!key) return response(400, { error: 'S3 key is required.' });

    
    try {
      await s3.headObject({ Bucket: BUCKET_NAME, Key: key }).promise();
    } catch {
      return response(404, { error: 'File not found in storage. Upload may have failed.' });
    }

    const resumeURL = `https://${BUCKET_NAME}.s3.amazonaws.com/${key}`;

    
    await dynamoDB.update({
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression: 'SET resumeURL = :resumeURL, resumeKey = :key, resumeUpdatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':resumeURL': resumeURL,
        ':key': key,
        ':updatedAt': new Date().toISOString(),
      },
    }).promise();

    
    const viewUrl = await s3.getSignedUrlPromise('getObject', {
      Bucket: BUCKET_NAME,
      Key: key,
      Expires: URL_EXPIRY,
    });

    return response(200, {
      message: 'Resume uploaded successfully.',
      resumeURL,
      viewUrl,
    });
  } catch (err) {
    console.error('Confirm upload error:', err);
    return response(500, { error: 'Failed to save resume information.' });
  }
};

const getResumeUrl = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const user = await dynamoDB.get({ TableName: USERS_TABLE, Key: { userId } }).promise();

    if (!user.Item || !user.Item.resumeKey) {
      return response(404, { error: 'No resume uploaded yet.' });
    }

    const viewUrl = await s3.getSignedUrlPromise('getObject', {
      Bucket: BUCKET_NAME,
      Key: user.Item.resumeKey,
      Expires: URL_EXPIRY,
    });

    return response(200, {
      resumeURL: user.Item.resumeURL,
      viewUrl,
      uploadedAt: user.Item.resumeUpdatedAt,
    });
  } catch (err) {
    console.error('Get resume URL error:', err);
    return response(500, { error: 'Failed to get resume URL.' });
  }
};

const deleteResume = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const user = await dynamoDB.get({ TableName: USERS_TABLE, Key: { userId } }).promise();

    if (!user.Item || !user.Item.resumeKey) {
      return response(404, { error: 'No resume found to delete.' });
    }

    await s3.deleteObject({ Bucket: BUCKET_NAME, Key: user.Item.resumeKey }).promise();

    await dynamoDB.update({
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression: 'REMOVE resumeURL, resumeKey, resumeUpdatedAt',
    }).promise();

    return response(200, { message: 'Resume deleted successfully.' });
  } catch (err) {
    console.error('Delete resume error:', err);
    return response(500, { error: 'Failed to delete resume.' });
  }
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});

  const path = event.path || '';
  const method = event.httpMethod;

  if (method === 'POST' && path.endsWith('/upload-url')) return getUploadUrl(event);
  if (method === 'POST' && path.endsWith('/confirm')) return confirmUpload(event);
  if (method === 'GET') return getResumeUrl(event);
  if (method === 'DELETE') return deleteResume(event);

  return response(404, { error: 'Route not found.' });
};
