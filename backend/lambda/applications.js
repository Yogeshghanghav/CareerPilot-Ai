const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');

const dynamoDB = new AWS.DynamoDB.DocumentClient();
const APPLICATIONS_TABLE = process.env.APPLICATIONS_TABLE || 'CareerPilot-Applications';

const VALID_STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'OPTIONS,POST,GET,PUT,DELETE',
};

const response = (statusCode, body) => ({
  statusCode,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const getUserId = (event) => event.requestContext?.authorizer?.userId;

const createApplication = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const body = JSON.parse(event.body || '{}');
    const { company, role, description, jobUrl, appliedDate, status, notes } = body;

    if (!company?.trim()) return response(400, { error: 'Company name is required.' });
    if (!role?.trim()) return response(400, { error: 'Job role is required.' });
    if (!status || !VALID_STATUSES.includes(status)) {
      return response(400, { error: `Status must be one of: ${VALID_STATUSES.join(', ')}.` });
    }

    const applicationId = uuidv4();
    const createdAt = new Date().toISOString();

    const application = {
      applicationId,
      userId,
      company: company.trim(),
      role: role.trim(),
      description: description?.trim() || '',
      jobUrl: jobUrl?.trim() || '',
      appliedDate: appliedDate || createdAt.split('T')[0],
      status,
      notes: notes?.trim() || '',
      createdAt,
      updatedAt: createdAt,
    };

    await dynamoDB.put({ TableName: APPLICATIONS_TABLE, Item: application }).promise();

    return response(201, { message: 'Application added successfully.', application });
  } catch (err) {
    console.error('Create application error:', err);
    return response(500, { error: 'Failed to create application.' });
  }
};

const listApplications = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const { status, search } = event.queryStringParameters || {};

    const params = {
      TableName: APPLICATIONS_TABLE,
      IndexName: 'userId-index',
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: { ':userId': userId },
    };

    const result = await dynamoDB.query(params).promise();
    let applications = result.Items || [];

    if (status && VALID_STATUSES.includes(status)) {
      applications = applications.filter((a) => a.status === status);
    }

    if (search) {
      const q = search.toLowerCase();
      applications = applications.filter(
        (a) =>
          a.company.toLowerCase().includes(q) ||
          a.role.toLowerCase().includes(q) ||
          (a.notes || '').toLowerCase().includes(q)
      );
    }

    applications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    
    const stats = {
      total: applications.length,
      applied: applications.filter((a) => a.status === 'Applied').length,
      interview: applications.filter((a) => a.status === 'Interview').length,
      selected: applications.filter((a) => a.status === 'Selected').length,
      rejected: applications.filter((a) => a.status === 'Rejected').length,
    };

    return response(200, { applications, stats });
  } catch (err) {
    console.error('List applications error:', err);
    return response(500, { error: 'Failed to fetch applications.' });
  }
};

const getApplication = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const applicationId = event.pathParameters?.applicationId;
    if (!applicationId) return response(400, { error: 'Application ID is required.' });

    const result = await dynamoDB.get({
      TableName: APPLICATIONS_TABLE,
      Key: { applicationId },
    }).promise();

    if (!result.Item) return response(404, { error: 'Application not found.' });
    if (result.Item.userId !== userId) return response(403, { error: 'Access denied.' });

    return response(200, { application: result.Item });
  } catch (err) {
    console.error('Get application error:', err);
    return response(500, { error: 'Failed to fetch application.' });
  }
};

const updateApplication = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const applicationId = event.pathParameters?.applicationId;
    if (!applicationId) return response(400, { error: 'Application ID is required.' });

    const existing = await dynamoDB.get({
      TableName: APPLICATIONS_TABLE,
      Key: { applicationId },
    }).promise();

    if (!existing.Item) return response(404, { error: 'Application not found.' });
    if (existing.Item.userId !== userId) return response(403, { error: 'Access denied.' });

    const body = JSON.parse(event.body || '{}');
    const { company, role, description, jobUrl, appliedDate, status, notes } = body;

    if (status && !VALID_STATUSES.includes(status)) {
      return response(400, { error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}.` });
    }

    const updates = {};
    const expressionParts = [];
    const attrNames = {};
    const attrValues = { ':updatedAt': new Date().toISOString() };

    expressionParts.push('updatedAt = :updatedAt');

    if (company !== undefined) { expressionParts.push('#company = :company'); attrNames['#company'] = 'company'; attrValues[':company'] = company.trim(); }
    if (role !== undefined) { expressionParts.push('#role = :role'); attrNames['#role'] = 'role'; attrValues[':role'] = role.trim(); }
    if (description !== undefined) { expressionParts.push('description = :description'); attrValues[':description'] = description.trim(); }
    if (jobUrl !== undefined) { expressionParts.push('jobUrl = :jobUrl'); attrValues[':jobUrl'] = jobUrl.trim(); }
    if (appliedDate !== undefined) { expressionParts.push('appliedDate = :appliedDate'); attrValues[':appliedDate'] = appliedDate; }
    if (status !== undefined) { expressionParts.push('#status = :status'); attrNames['#status'] = 'status'; attrValues[':status'] = status; }
    if (notes !== undefined) { expressionParts.push('notes = :notes'); attrValues[':notes'] = notes.trim(); }

    const params = {
      TableName: APPLICATIONS_TABLE,
      Key: { applicationId },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeValues: attrValues,
      ReturnValues: 'ALL_NEW',
    };

    if (Object.keys(attrNames).length > 0) params.ExpressionAttributeNames = attrNames;

    const result = await dynamoDB.update(params).promise();

    return response(200, { message: 'Application updated successfully.', application: result.Attributes });
  } catch (err) {
    console.error('Update application error:', err);
    return response(500, { error: 'Failed to update application.' });
  }
};

const deleteApplication = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const applicationId = event.pathParameters?.applicationId;
    if (!applicationId) return response(400, { error: 'Application ID is required.' });

    const existing = await dynamoDB.get({
      TableName: APPLICATIONS_TABLE,
      Key: { applicationId },
    }).promise();

    if (!existing.Item) return response(404, { error: 'Application not found.' });
    if (existing.Item.userId !== userId) return response(403, { error: 'Access denied.' });

    await dynamoDB.delete({ TableName: APPLICATIONS_TABLE, Key: { applicationId } }).promise();

    return response(200, { message: 'Application deleted successfully.' });
  } catch (err) {
    console.error('Delete application error:', err);
    return response(500, { error: 'Failed to delete application.' });
  }
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});

  const path = event.path || '';
  const method = event.httpMethod;
  const hasId = !!event.pathParameters?.applicationId;

  if (method === 'POST' && !hasId) return createApplication(event);
  if (method === 'GET' && !hasId) return listApplications(event);
  if (method === 'GET' && hasId) return getApplication(event);
  if (method === 'PUT' && hasId) return updateApplication(event);
  if (method === 'DELETE' && hasId) return deleteApplication(event);

  return response(404, { error: 'Route not found.' });
};
