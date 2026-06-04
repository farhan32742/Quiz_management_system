#!/usr/bin/env node

const dotenv = require('dotenv');
const Joi = require('joi');

// Load environment variables from .env file
dotenv.config();

// Define schema for environment variables validation
const envSchema = Joi.object({
  PORT: Joi.number().default(5000),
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
  console.error('❌ Environment validation failed:');
  console.error(error.details.map(detail => `  - ${detail.message}`).join('\n'));
  console.log('\n💡 Please check your .env file against .env.example');
  process.exit(1);
}

console.log('✅ Environment variables validated successfully!');
console.log('\n📋 Current configuration:');
console.log(`   PORT: ${envVars.PORT}`);
console.log(`   MYSQL_HOST: ${envVars.MYSQL_HOST}`);
console.log(`   MYSQL_USER: ${envVars.MYSQL_USER}`);
console.log(`   MYSQL_DATABASE: ${envVars.MYSQL_DATABASE}`);
console.log(`   MYSQL_PORT: ${envVars.MYSQL_PORT}`);
console.log(`   JWT_SECRET: ${envVars.JWT_SECRET ? '✅ Set' : '❌ Missing'}`);
console.log(`   NODE_ENV: ${envVars.NODE_ENV}`);

process.exit(0);
