/**
 * Database Module Barrel Export
 * 
 * Consolidates all database exports for easier imports throughout the app.
 * Use: import { db, emailMessages } from '@/database'
 */

// Export database client
export { db } from './client';

// Export all schema tables and types
export * from './schema';

// Export Neo4j client and utilities
export {
  getNeo4jDriver,
  getNeo4jSession,
  executeReadQuery,
  executeWriteQuery,
  executeBatchWrite,
  closeNeo4jDriver,
  initializeNeo4jSchema,
  checkNeo4jHealth,
  getNeo4jStats,
} from './neo4j-client';
