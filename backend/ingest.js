const { MongoClient } = require('mongodb');
require('dotenv').config();

async function ingestData(textChunks) {
    const client = new MongoClient(process.env.MONGO_URI);
    try {
        await client.connect();
        const db = client.db('E-commerce'); // Targeting your existing database
        const collection = db.collection('documents');

        // Dynamically import the ES Module
        const { pipeline } = await import('@xenova/transformers');
        const generateEmbedding = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

        for (const chunk of textChunks) {
            const output = await generateEmbedding(chunk, { pooling: 'mean', normalize: true });
            const embedding = Array.from(output.data);

            await collection.insertOne({
                text: chunk,
                embedding: embedding
            });
        }
        console.log("Data vectorized and saved successfully!");
    } catch (error) {
        console.error(error);
    } finally {
        await client.close();
    }
}

// Add your custom M-Pesa or business knowledge here
ingestData([
    "welcome to kocho E-commerce help centre",
    "Hello, how can I help you",
]);