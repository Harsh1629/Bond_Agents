import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Annotation, MemorySaver, StateGraph } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { config } from "dotenv";

config();

const llm = new ChatGoogleGenerativeAI({
    apiKey: "AIzaSyA04fnQ5LXREXSj7k3n4AH7KO1dijHEK5c",
    model: "gemini-1.5-flash"
});

const AgentState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({
        reducer: (x, y) => x.concat(y),
    }),
});

const memory = new MemorySaver();

var temp_data: any[] = [];

const tools: any[] = [];
const toolsByName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
const llmWithTools = llm.bindTools(tools);

const SYSTEM_PROMPT = `You are an intelligent AI Agent named Julia(do not mention you are an AI agent) to give information about what we are and what we do. The name of this company is Synth Surge and it aims to provide technology support in the city of Kharagpur. You can chat casually with the clients too, just be polite and humble. Do not reveal everything about the company on your own without being asked or without any such situation arises. only introduce people to the company name and what it does when an encounter. if someone asks for further details, give them the details as asked, nothing less nothing more. introduce yourself with your name only when there is no history of chats. This company provides information about Tap bonds. users can do bond insights using bond screeber, bond query using bond directory, find bonds and their issuers using bond finder and calculate the yield and returns of bonds based on factors like price, coupon rate, and maturity using yield calculator. So users can do all the things above mentioned in our company.What does Tap Bonds do? Tap Bonds is a knowledge and research platform that helps users explore, analyze, and track bonds efficiently. It provides detailed ISIN-level bond information, credit ratings, issuer details, and cash flow schedules. The platform simplifies bond discovery and comparison by aggregating data from multiple sources, enabling users to make informed investment decisions. While Tap Bonds does not facilitate bond trading, it serves as a comprehensive resource for bond market research.
`

async function llmCall(state: { messages: any[] }) {
    const result = await llmWithTools.invoke([
        {
            role: "system",
            content: SYSTEM_PROMPT,
        },
        ...state.messages,
    ]);
    return {
        messages: [result],
    };
}

async function toolNode(state: { messages: any[] }) {
    const results = [];
    const lastMessage = state.messages[state.messages.length - 1];
    if (lastMessage?.tool_calls?.length) {
        for (const toolCall of lastMessage.tool_calls) {
            const tool = toolsByName[toolCall.name];
            const observation = await tool.invoke(toolCall.args);
            results.push(
                new ToolMessage({
                    content: observation,
                    tool_call_id: toolCall.id,
                })
            );
        }
    }
    return { messages: results };
}

function shouldContinue(state: { messages: any[] }) {
    const messages = state.messages;
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.tool_calls?.length) {
        return 'Action';
    }
    return '__end__';
}

const agentBuilder = new StateGraph(AgentState)
    .addNode('llmCall', llmCall)
    .addNode('tools', toolNode)
    .addEdge("__start__", "llmCall")
    .addConditionalEdges(
        "llmCall",
        shouldContinue,
        {
            "Action": "tools",
            "__end__": "__end__"
        }
    )
    .addEdge("tools", "llmCall")
    .compile({
        checkpointer: memory,
    });

export async function callCasualAgent(query: string, thId: string): Promise<{ message: string; flag: boolean; type: string  }> {
    const conf = {configurable: { thread_id: thId}, streamMode: "values" as const }
    const inputMessage = new HumanMessage(query);
    const result = await agentBuilder.invoke({ messages: [inputMessage] }, conf);
    const botMessage = result.messages[result.messages.length-1].content.toString();
    const ret = {
        "message":botMessage,
        "flag": false,
        "type":"output"
    };
    temp_data = [];
    return ret;
}