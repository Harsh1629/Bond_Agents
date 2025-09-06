import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { ChatModel } from './model';
import { v4 as UUID } from 'uuid';
import generateResponse from './aimodel';
dotenv.config();

const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).send('Hello World!');
});

function genThreadId() {
  return (Math.floor(Math.random() * 999) + 1).toString();
}

app.get('/api/v1/chats', async (req, res) => {
  try {
    const chats = await ChatModel.find({}, { chatHistory: 0 });
    res.status(200).json({
      chats: chats
    });
    return;
  } catch (e) {
    res.status(200).json({
      message: "Internal Server Error",
      actualCode: 500
    })
  }
});

app.get('/api/v1/chat/:slug', async (req, res) => {
  try {
    const slug = req.params.slug
    if (!slug || typeof slug !== 'string') {
      res.status(200).json({
        message: "send a valid slug",
        actualCode: 404
      })
      return;
    }
    const FoundChat = await ChatModel.findOne({
      slug: slug
    })
    if (!FoundChat) {
      res.status(200).json({
        message: "chat not found",
        actualCode: 404
      })
      return;
    }
    res.status(200).json({
      message: "chat found",
      actualCode: 200,
      chatHistory: FoundChat.chatHistory
    });
  } catch (e) {
    res.status(200).json({
      message: "Internal Server Error",
      actualCode: 500
    })
  }
})

app.delete('/api/v1/chat/:slug', async (req, res) => {
  try {
    const slug = req.params.slug;
    const chat = await ChatModel.findOne({ slug });
    if (!chat) {
      res.status(200).json({ message: 'Chat not found', actualCode: 404 });
      return;
    }
    await ChatModel.deleteOne({ slug });
    res.status(200).json({ message: 'Chat deleted', actualCode: 200 });
  } catch (e) {
    res.status(200).json({ message: 'Internal server error', actualCode: 500 });
  }
})

app.post('/api/v1/chat', async (req, res) => {
  try {
    const { slug, userMessage } = req.body;
    const formattedMessage = {
      flag: false,
      message: userMessage,
      type: ""
    }
    if (slug === '') {
      const threadId = genThreadId();
      const newChat = new ChatModel({
        slug: UUID(),
        title: userMessage.substring(0, 20),
        chatHistory: [{ text: formattedMessage, sender: 'user' }],
        threadId: threadId
      });
      await newChat.save();
      // response from ai
      const response = await generateResponse(userMessage, threadId);
      console.log(response);
      //
      setTimeout(() => {
        newChat.chatHistory.push({ text: response, sender: 'bot' });
        newChat.save();
      }, 1000);
      res.status(201).json({ message: 'Chat created', actualCode: 201, slug: newChat.slug, response: response, title: newChat.title });
    } else {
      const ExistingChat = await ChatModel.findOne({ slug });
      if (!ExistingChat) {
        res.status(404).json({ message: 'Chat not found', actualCode: 404 });
        return;
      }
      const formattedMessage = {
        message: userMessage,
        flag: false,
        type: ""
      }
      ExistingChat.chatHistory.push({ text: formattedMessage, sender: 'user' });
      // response from ai
      const response = await generateResponse(userMessage, ExistingChat.threadId);
      //
      setTimeout(async () => {
        ExistingChat.chatHistory.push({ text: response, sender: 'bot' });
        await ExistingChat.save();
      }, 1000);
      res.status(200).json({ message: 'Chat found', actualCode: 200, slug: ExistingChat.slug, response: response });
    }
  } catch (error) {
    res.status(200).json({ message: 'Internal server error', actualCode: 500 });
  }
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});