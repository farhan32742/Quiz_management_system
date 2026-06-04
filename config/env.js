const dotenv = require('dotenv');
const Joi = require('joi');

// Load environment variables from .env file
dotenv.config();

// Define schema for environment variables validation
const envSchema = Joi.object({
  PORT: Joi.number().default(5001),
  MYSQL_HOST: Joi.string().required(),
  MYSQL_USER: Joi.string().required(),
  MYSQL_PASSWORD: Joi.string().required(),
  MYSQL_DATABASE: Joi.string().required(),
  MYSQL_PORT: Joi.number().default(3306),
  JWT_SECRET: Joi.string().min(10).required(),
  NODE_ENV: Joi.string().valid('development', 'production').default('development'),
}).unknown(true);

// Validate environment variables
const { error, value: envVars } = envSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const config = {
  port: envVars.PORT,
  mysql: {
    host: envVars.MYSQL_HOST,
    user: envVars.MYSQL_USER,
    password: envVars.MYSQL_PASSWORD,
    database: envVars.MYSQL_DATABASE,
    port: envVars.MYSQL_PORT,
  },
  jwtSecret: envVars.JWT_SECRET,
  nodeEnv: envVars.NODE_ENV,
};

module.exports = config;
