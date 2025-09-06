import mongoose from "mongoose";
import {config} from "dotenv";
config();

const MONGO_URI = process.env.MONGO_URI;

const Schema = mongoose.Schema;
const model = mongoose.model;

try {
    if (!MONGO_URI) {
        throw new Error('Mongo URI is missing');
    }
    mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
} catch (error) {
    console.log(error);
}

const ChatSchema = new Schema({
    slug: {
        type: String,
        required: true
    },
    chatHistory: {
        type: Array,
        default: []
    },
    title:{
        type: String,
        required: false
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    threadId: {
        type: String,
        default: "",
        required: true
    }
});

export const ChatModel = model('chat', ChatSchema);