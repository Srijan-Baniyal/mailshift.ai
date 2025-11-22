import neo4j, { Driver, Session, Result } from 'neo4j-driver';

/**
 * Neo4j Database Client
 * 
 * Manages connections to Neo4j graph database for knowledge graph storage.
 * Handles connection pooling, session management, and query execution.
 */

let driver: Driver | null = null;

/**
 * Initialize Neo4j driver with connection pooling
 */
export function initNeo4jDriver(): Driver {
  if (driver) {
    return driver;
  }

  const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
  const username = process.env.NEO4J_USERNAME || 'neo4j';
  const password = process.env.NEO4J_PASSWORD || 'password';

  driver = neo4j.driver(
    uri,
    neo4j.auth.basic(username, password),
    {
      maxConnectionPoolSize: 50,
      connectionAcquisitionTimeout: 60000, // 60 seconds
      maxTransactionRetryTime: 30000, // 30 seconds
      logging: {
        level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
        logger: (level, message) => {
          if (level === 'error') {
            console.error('[Neo4j]', message);
          } else if (level === 'warn') {
            console.warn('[Neo4j]', message);
          } else if (process.env.NODE_ENV !== 'production') {
            console.log('[Neo4j]', message);
          }
        }
      }
    }
  );

  // Verify connectivity
  driver.verifyConnectivity()
    .then(() => console.log('✅ Neo4j connected successfully'))
    .catch(err => console.error('❌ Neo4j connection failed:', err));

  return driver;
}

/**
 * Get Neo4j driver instance
 */
export function getNeo4jDriver(): Driver {
  if (!driver) {
    return initNeo4jDriver();
  }
  return driver;
}

/**
 * Get a new Neo4j session
 */
export function getNeo4jSession(database?: string): Session {
  const driver = getNeo4jDriver();
  return driver.session({ 
    database: database || process.env.NEO4J_DATABASE || 'neo4j'
  });
}

/**
 * Convert Neo4j values to JavaScript primitives
 * Handles Neo4j Integer objects and BigInt values
 */
function convertNeo4jValue(value: any): any {
  if (value === null || value === undefined) {
    return value;
  }
  
  // Handle Neo4j Integer objects
  if (neo4j.isInt(value)) {
    return value.toNumber();
  }
  
  // Handle BigInt
  if (typeof value === 'bigint') {
    return Number(value);
  }
  
  // Handle arrays
  if (Array.isArray(value)) {
    return value.map(convertNeo4jValue);
  }
  
  // Handle objects (but not Date objects or other special types)
  if (typeof value === 'object' && value.constructor === Object) {
    const converted: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      converted[key] = convertNeo4jValue(val);
    }
    return converted;
  }
  
  return value;
}

/**
 * Execute a read query
 */
export async function executeReadQuery<T = any>(
  cypher: string,
  params?: Record<string, any>
): Promise<T[]> {
  const session = getNeo4jSession();
  try {
    const result = await session.executeRead(tx =>
      tx.run(cypher, params)
    );
    return result.records.map(record => convertNeo4jValue(record.toObject()) as T);
  } finally {
    await session.close();
  }
}

/**
 * Execute a write query
 */
export async function executeWriteQuery<T = any>(
  cypher: string,
  params?: Record<string, any>
): Promise<T[]> {
  const session = getNeo4jSession();
  try {
    const result = await session.executeWrite(tx =>
      tx.run(cypher, params)
    );
    return result.records.map(record => convertNeo4jValue(record.toObject()) as T);
  } finally {
    await session.close();
  }
}

/**
 * Execute multiple write queries in a single transaction
 */
export async function executeBatchWrite(
  queries: Array<{ cypher: string; params?: Record<string, any> }>
): Promise<any[]> {
  const session = getNeo4jSession();
  try {
    return await session.executeWrite(async tx => {
      const results: any[] = [];
      for (const query of queries) {
        const result = await tx.run(query.cypher, query.params);
        results.push(result);
      }
      return results;
    });
  } finally {
    await session.close();
  }
}

/**
 * Close Neo4j driver and all connections
 */
export async function closeNeo4jDriver(): Promise<void> {
  if (driver) {
    await driver.close();
    driver = null;
    console.log('Neo4j driver closed');
  }
}

/**
 * Initialize database schema and constraints
 */
export async function initializeNeo4jSchema(): Promise<void> {
  console.log('Initializing Neo4j schema...');
  
  const session = getNeo4jSession();
  
  try {
    // Create constraints for uniqueness
    const constraints = [
      // Entity constraints
      `CREATE CONSTRAINT entity_id_unique IF NOT EXISTS
       FOR (e:Entity) REQUIRE e.id IS UNIQUE`,
      
      // Person constraints
      `CREATE CONSTRAINT person_email_unique IF NOT EXISTS
       FOR (p:Person) REQUIRE p.email IS UNIQUE`,
      
      // Organization constraints
      `CREATE CONSTRAINT org_name_unique IF NOT EXISTS
       FOR (o:Organization) REQUIRE (o.name, o.accountId) IS UNIQUE`,
      
      // Topic constraints
      `CREATE CONSTRAINT topic_name_unique IF NOT EXISTS
       FOR (t:Topic) REQUIRE (t.name, t.accountId) IS UNIQUE`,
      
      // Project constraints
      `CREATE CONSTRAINT project_name_unique IF NOT EXISTS
       FOR (pr:Project) REQUIRE (pr.name, pr.accountId) IS UNIQUE`,
      
      // Email constraints
      `CREATE CONSTRAINT email_message_id_unique IF NOT EXISTS
       FOR (e:Email) REQUIRE e.messageId IS UNIQUE`,
    ];
    
    for (const constraint of constraints) {
      try {
        await session.run(constraint);
      } catch (error: any) {
        // Ignore errors for existing constraints
        if (!error.message?.includes('already exists')) {
          console.warn('Constraint creation warning:', error.message);
        }
      }
    }
    
    // Create indexes for performance
    const indexes = [
      `CREATE INDEX entity_type_idx IF NOT EXISTS
       FOR (e:Entity) ON (e.type)`,
      
      `CREATE INDEX entity_account_idx IF NOT EXISTS
       FOR (e:Entity) ON (e.accountId)`,
      
      `CREATE INDEX person_name_idx IF NOT EXISTS
       FOR (p:Person) ON (p.name)`,
      
      `CREATE INDEX organization_domain_idx IF NOT EXISTS
       FOR (o:Organization) ON (o.domain)`,
      
      `CREATE INDEX topic_name_idx IF NOT EXISTS
       FOR (t:Topic) ON (t.name)`,
      
      `CREATE INDEX email_date_idx IF NOT EXISTS
       FOR (e:Email) ON (e.dateSent)`,
      
      `CREATE INDEX email_account_idx IF NOT EXISTS
       FOR (e:Email) ON (e.accountId)`,
    ];
    
    for (const index of indexes) {
      try {
        await session.run(index);
      } catch (error: any) {
        if (!error.message?.includes('already exists')) {
          console.warn('Index creation warning:', error.message);
        }
      }
    }
    
    console.log('✅ Neo4j schema initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize Neo4j schema:', error);
    throw error;
  } finally {
    await session.close();
  }
}

/**
 * Health check for Neo4j connection
 */
export async function checkNeo4jHealth(): Promise<boolean> {
  try {
    const driver = getNeo4jDriver();
    await driver.verifyConnectivity();
    return true;
  } catch (error) {
    console.error('Neo4j health check failed:', error);
    return false;
  }
}

/**
 * Get database statistics
 */
export async function getNeo4jStats(): Promise<{
  nodeCount: number;
  relationshipCount: number;
  entities: Record<string, number>;
}> {
  const session = getNeo4jSession();
  
  try {
    // Get total node count
    const nodeResult = await session.run('MATCH (n) RETURN count(n) as count');
    const nodeCount = nodeResult.records[0]?.get('count').toNumber() || 0;
    
    // Get total relationship count
    const relResult = await session.run('MATCH ()-[r]->() RETURN count(r) as count');
    const relationshipCount = relResult.records[0]?.get('count').toNumber() || 0;
    
    // Get entity counts by type
    const entityResult = await session.run(`
      MATCH (e:Entity)
      RETURN e.type as type, count(e) as count
    `);
    
    const entities: Record<string, number> = {};
    entityResult.records.forEach(record => {
      const type = record.get('type');
      const count = record.get('count').toNumber();
      entities[type] = count;
    });
    
    return { nodeCount, relationshipCount, entities };
  } finally {
    await session.close();
  }
}

// Initialize driver on module load
if (process.env.NEO4J_URI) {
  initNeo4jDriver();
}
