/**
 * GraphRAG Initialization for Next.js App
 * 
 * Automatically starts background processing when the app starts.
 * Import this in your root layout or app entry point.
 */

import { graphRAGProcessor } from './background-processor';

// Start the processor when the module is imported
if (typeof window === 'undefined') {
  // Only run on server side
  const startProcessor = async () => {
    try {
      console.log('🎯 Initializing GraphRAG system...');
      
      // Start background processor with 30-minute interval
      await graphRAGProcessor.start(30);
      
      console.log('✅ GraphRAG system initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize GraphRAG system:', error);
    }
  };

  // Start on next tick to avoid blocking app startup
  setTimeout(startProcessor, 5000); // 5 second delay after app starts
}

// Export processor for manual control if needed
export { graphRAGProcessor };
