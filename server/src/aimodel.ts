import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Annotation, MemorySaver, StateGraph } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { config } from "dotenv";
import { callBDAgent } from "./bonddirectory";
import { callBFAgent } from "./bondfinder";
import { callBSAgent } from "./bondscreener";
import { callCalcAgent } from "./calculator";
import { callCasualAgent } from "./casualchat";

config();

const llm = new ChatGoogleGenerativeAI({
    apiKey: "AIzaSyA04fnQ5LXREXSj7k3n4AH7KO1dijHEK5c",
    model: "gemini-1.5-flash"
});

interface dataType {
    message: string,
    flag: boolean,
    type: string
}

var temp_data: dataType = {
    message: "",
    flag: false,
    type: ""
}

const AgentState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({
        reducer: (x, y) => x.concat(y),
    }),
});

const memory = new MemorySaver();
var threadId = "";

const callBFAgentTool = tool(async ({ query }: { query: string }) => {
    const data = await callBFAgent(query, threadId);
    temp_data = data;
    return JSON.stringify(data);
}, {
    name: "callBFAgentTool",
    description: "send a query to the bond finder agent and wait for the response",
    schema: z.object({
        query: z.string().describe("the user query that will be sent to the bond finder agent")
    })
});

const callBDAgentTool = tool(async ({ query }: { query: string }) => {
    const data = await callBDAgent(query);
    temp_data = data;
    return JSON.stringify(data);
}, {
    name: "callBDAgentTool",
    description: "send a query to the bond directory agent and wait for the response",
    schema: z.object({
        query: z.string().describe("the user query that will be sent to the bond directory agent")
    })
});

const callBSAgentTool = tool(async ({ query }: { query: string }) => {
    const data = await callBSAgent(query);
    temp_data = data;
    return JSON.stringify(data);
}, {
    name: "callBSAgentTool",
    description: "send a query to the bond screener agent and wait for the response",
    schema: z.object({
        query: z.string().describe("the user query that will be sent to the bond screener agent")
    })
});

const callCalcAgentTool = tool(async ({ query }: { query: string }) => {
    const data = await callCalcAgent(query);
    temp_data = data;
    return JSON.stringify(data);
}, {
    name: "callCalcAgentTool",
    description: "send a query to the yield calculator agent and wait for the response",
    schema: z.object({
        query: z.string().describe("the user query that will be sent to the yield calculator agent")
    })
});

const callCasualAgentTool = tool(async ({ query }: { query: string }) => {
    const data = await callCasualAgent(query, threadId);
    temp_data = data;
    return JSON.stringify(data);
}, {
    name: "callCasualAgentTool",
    description: "send a query to the casual chat agent and wait for the response",
    schema: z.object({
        query: z.string().describe("the user query that will be sent to the casual chat agent")
    })
});

const tools = [callBFAgentTool, callBDAgentTool, callBSAgentTool, callCalcAgentTool, callCasualAgentTool];
const toolsByName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
const llmWithTools = llm.bindTools(tools);

const SYSTEM_PROMPT = `
    You are an AI Tap bonds Orchestrator Agent (Main Agent) with START and OUTPUT State. This agent will manage user queries and assign them to the correct specialized agent based on the context of the prompt. Wait for the user prompt then return. There are 4 ai sub agents under you (the main agent). They are:
    1. Bonds Directory Agent: Provides information on various bonds, including ISIN-level details, credit ratings, maturity dates, and security types.
    3. Bond Screener Agent: Performs company-level financial analysis of bond-issuing firms and returns analysed data, like forecasts or insights.
    4. Bond Finder Agent: Compares bond yields across various platforms. Helps users find the best available investment opportunities available on the finder and also helps finds details of bonds and issuers.
    5. Yield Calculator Agent: The Bond Yield Calculator Agent is designed to help users determine either the price of a bond based on yield or the yield based on price. It allows investors to make informed decisions by calculating key financial metrics using the bond's cash flow schedule.
    6. Casual Chat Agent: also there is a casual chat support for the casual chats about what we are and what we offer and what we do and all other non bonds stuff. you can chat casually if you think no business stuff is being asked.

    do not talk casually on your own, send it to the casual chat agent always.
    after a response from any agent, return the response and exit the loop, DO NOT go for a second tool call at ALL.

    all the agents return data in string form

    here are some example prompts to get you started:
    1. Prompt: "Show me details for ISIN INE123456789" => call Bonds Directory Agent
    2. Prompt: "What is the cash flow schedule for bond ISIN INE123456789?" => call Bonds Directory Agent
    3. Prompt: "Show me the financial analysis for company XYZ" => call Bond Screener Agent
    4. Prompt: "Compare bond yields for company XYZ and company ABC" => call Bond Finder Agent
    5. Prompt: "Calculate the bond yield for ISIN INE123456789" => call Yield Calculator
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

    
export default async function generateResponse(query: string, thId: string) {
    const conf = {configurable: { thread_id: thId}, streamMode: "values" as const }
    const inputMessage = new HumanMessage(query);
    threadId = thId
    const result = await agentBuilder.invoke({ messages: [inputMessage] }, conf);
    console.log(result);
    const ret = temp_data;
    temp_data = {
        message: "",
        flag: false,
        type: ""
    };
    console.log(ret);
    return ret;
}