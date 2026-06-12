const AWS = require('aws-sdk');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const dynamoDB = new AWS.DynamoDB.DocumentClient();
const USERS_TABLE = process.env.USERS_TABLE || 'CareerPilot-Users';
const JWT_SECRET = process.env.JWT_SECRET;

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

const register = async (event) => {
  try {
    const { name, email, password } = JSON.parse(event.body || '{}');

    if (!name || !email || !password) {
      return response(400, { error: 'Name, email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return response(400, { error: 'Invalid email format.' });
    }
    if (password.length < 6) {
      return response(400, { error: 'Password must be at least 6 characters.' });
    }

    
    const existing = await dynamoDB.query({
      TableName: USERS_TABLE,
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email.toLowerCase() },
    }).promise();

    if (existing.Items && existing.Items.length > 0) {
      return response(409, { error: 'An account with this email already exists.' });
    }

    const userId = uuidv4();
    const passwordHash = await bcrypt.hash(password, 12);
    const createdAt = new Date().toISOString();

    const user = {
      userId,
      name: name.trim(),
      email: email.toLowerCase(),
      passwordHash,
      resumeURL: null,
      createdAt,
    };

    await dynamoDB.put({ TableName: USERS_TABLE, Item: user }).promise();

    const token = jwt.sign({ userId, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    return response(201, {
      message: 'Account created successfully.',
      token,
      user: { userId, name: user.name, email: user.email, resumeURL: null, createdAt },
    });
  } catch (err) {
    console.error('Register error:', err);
    return response(500, { error: 'Registration failed. Please try again.' });
  }
};

const login = async (event) => {
  try {
    const { email, password } = JSON.parse(event.body || '{}');

    if (!email || !password) {
      return response(400, { error: 'Email and password are required.' });
    }

    const result = await dynamoDB.query({
      TableName: USERS_TABLE,
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email.toLowerCase() },
    }).promise();

    if (!result.Items || result.Items.length === 0) {
      return response(401, { error: 'Invalid email or password.' });
    }

    const user = result.Items[0];
    const passwordMatch = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatch) {
      return response(401, { error: 'Invalid email or password.' });
    }

    const token = jwt.sign({ userId: user.userId, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    return response(200, {
      message: 'Login successful.',
      token,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        resumeURL: user.resumeURL || null,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return response(500, { error: 'Login failed. Please try again.' });
  }
};

const getProfile = async (event) => {
  try {
    const userId = event.requestContext?.authorizer?.userId;
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const result = await dynamoDB.get({ TableName: USERS_TABLE, Key: { userId } }).promise();
    if (!result.Item) return response(404, { error: 'User not found.' });

    const { passwordHash, ...user } = result.Item;
    return response(200, { user });
  } catch (err) {
    console.error('Get profile error:', err);
    return response(500, { error: 'Failed to fetch profile.' });
  }
};

const updateProfile = async (event) => {
  try {
    const userId = event.requestContext?.authorizer?.userId;
    if (!userId) return response(401, { error: 'Unauthorized.' });

    const { name } = JSON.parse(event.body || '{}');
    if (!name || !name.trim()) return response(400, { error: 'Name is required.' });

    await dynamoDB.update({
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression: 'SET #name = :name, updatedAt = :updatedAt',
      ExpressionAttributeNames: { '#name': 'name' },
      ExpressionAttributeValues: { ':name': name.trim(), ':updatedAt': new Date().toISOString() },
    }).promise();

    return response(200, { message: 'Profile updated successfully.' });
  } catch (err) {
    console.error('Update profile error:', err);
    return response(500, { error: 'Failed to update profile.' });
  }
};

const authorizer = async (event) => {
  try {
    const token = event.authorizationToken?.replace('Bearer ', '');
    if (!token) throw new Error('No token');

    const decoded = jwt.verify(token, JWT_SECRET);
    return {
      principalId: decoded.userId,
      policyDocument: {
        Version: '2012-10-17',
        Statement: [{ Action: 'execute-api:Invoke', Effect: 'Allow', Resource: event.methodArn }],
      },
      context: { userId: decoded.userId, email: decoded.email },
    };
  } catch {
    throw new Error('Unauthorized');
  }
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return response(200, {});
  }

  
  if (event.type === 'TOKEN') return authorizer(event);

  const path = event.path || event.resource || '';
  const method = event.httpMethod;

  if (method === 'POST' && path.endsWith('/register')) return register(event);
  if (method === 'POST' && path.endsWith('/login')) return login(event);
  if (method === 'GET' && path.endsWith('/profile')) return getProfile(event);
  if (method === 'PUT' && path.endsWith('/profile')) return updateProfile(event);

  return response(404, { error: 'Route not found.' });
};
