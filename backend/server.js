require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./auth/routes');
const productRoutes = require('./products/routes');
const categoryRoutes = require('./categories/routes');
const cartRoutes = require('./cart/routes');
const orderRoutes = require('./orders/routes');
const paymentRoutes = require('./payement/routes');
const customerRoutes = require('./customers/routes');
const inventoryRoutes = require('./inventory/routes');
const reviewRoutes = require('./reviews/routes');

const app = express();

// --- Middleware ---
app.use(cors()); // Allows frontend React app to make requests to this API
app.use(express.json()); // Parses incoming JSON payloads (e.g., from POST/PUT requests)
app.use(express.urlencoded({ extended: true })); // Parses URL-encoded data

// --- Database Connection ---
const connectDB = async() => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`[Database] MongoDB Connected successfully on host: ${conn.connection.host}`);
    } catch (error) {
        console.error(`[Database] Connection Error: ${error.message}`);
        // Exit the Node process if the database connection fails to avoid silent errors
        process.exit(1);
    }
};

// Initialize connection
connectDB();

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/reviews', reviewRoutes);

let embeddingPipelinePromise;

const createEmbedding = async (text) => {
    if (!embeddingPipelinePromise) {
        embeddingPipelinePromise = import('@xenova/transformers')
            .then(({ pipeline }) => pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2'))
            .catch((error) => {
                embeddingPipelinePromise = undefined;
                throw error;
            });
    }

    const generateEmbedding = await embeddingPipelinePromise;
    const output = await generateEmbedding(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
};

app.post('/api/chat', async (req, res) => {
    const question = req.body && req.body.question;

    if (typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'A non-empty question is required' });
    }

    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
        return res.status(503).json({ error: 'Database is not available' });
    }

    const queryVector = await createEmbedding(question.trim());
    const collection = mongoose.connection.useDb('E-commerce').collection('documents');
    const answers = await collection.aggregate([
        {
            $vectorSearch: {
                index: process.env.MONGODB_VECTOR_INDEX || 'vector_index',
                path: 'embedding',
                queryVector,
                numCandidates: 50,
                limit: 5
            }
        },
        {
            $project: {
                _id: 0,
                text: 1,
                score: { $meta: 'vectorSearchScore' }
            }
        }
    ]).toArray();

    res.status(200).json({ answers });
});

// Basic health check route to verify server is up
app.get('/', (req, res) => {
    res.status(200).json({ message: 'Arel Software System API is running...' });
});

// Catch-all route for undefined endpoints
app.use((req, res, next) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Global Error Handler (catches errors thrown in routes)
app.use((err, req, res, next) => {
    console.error(err.stack || err);
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON payload' });
    }

    if (err.name === 'ValidationError') {
        return res.status(400).json({ error: 'Validation failed', message: err.message });
    }
    if (err.name === 'CastError') {
        return res.status(400).json({ error: 'Invalid identifier or value' });
    }
    if (err.code === 11000) {
        return res.status(409).json({ error: 'A record with that value already exists' });
    }
    const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
    return res.status(status).json({
        error: status === 500 ? 'Server Error' : err.message,
        message: status === 500 && process.env.NODE_ENV !== 'development' ? 'Something went wrong' : err.message
    });
});

// --- Server Initialization ---
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`[Server] Running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});