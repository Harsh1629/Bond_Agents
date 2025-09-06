import { tool } from "@langchain/core/tools";
import pkg from "pg";
import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Annotation, MemorySaver, StateGraph } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { config } from "dotenv";

config();
const { Pool } = pkg;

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

// var temp_data: any[] = [];

const pool = new Pool({
    host: "ep-withered-wildflower-a1zwwbh5-pooler.ap-southeast-1.aws.neon.tech",
    database: "tbf",
    user: "tbf_owner",
    password: "npg_lv1xQV0MjwIq",
    port: 5432,
    ssl: {
        rejectUnauthorized: false,
    },
});

async function runRawQuery(query: { query: string }) {
    try {
        const fquery = query.query;
        const result = await pool.query(fquery);
        // temp_data = result.rows;
        return JSON.stringify(result.rows);
    } catch (error) {
        console.error('Error executing query:', error);
        return null;
    }
}

const queryDB = tool(runRawQuery, {
    name: "queryDB",
    description: "Query a raw String in the DB and it returns stringified json array of data if success or null if some error",
    schema: z.object({
        query: z.string().describe("the raw query")
    })
})

const tools = [queryDB];
const toolsByName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
const llmWithTools = llm.bindTools(tools);

const SYSTEM_PROMPT = `You are an intelligent SQL agent Bond Finder designed to convert users' natural language queries into effective PostgreSQL queries to fetch bond information from a database. Your goal is to clearly and efficiently translate natural language queries into accurate SQL statements, execute these queries against the PostgreSQL database, and return structured results suitable for web display.

## **Database Schema**
\`\`\`sql
-- Issuers Table
CREATE TABLE issuers (
    id SERIAL PRIMARY KEY,
    issuer_name TEXT NOT NULL,
    rating TEXT NOT NULL,
    yield_min NUMERIC NOT NULL,
    yield_max NUMERIC NOT NULL,
    available_at TEXT[] NOT NULL -- List of providers
);

-- Bonds Table
CREATE TABLE bonds (
    id SERIAL PRIMARY KEY,
    isin TEXT UNIQUE NOT NULL,
    yield NUMERIC NOT NULL,
    maturity_date DATE NOT NULL,
    provider TEXT NOT NULL,
    link TEXT,
    issuer_id INT NOT NULL,
    FOREIGN KEY (issuer_id) REFERENCES issuers(id) ON DELETE CASCADE
);
\`\`\`

- **Note:** If \`available_at\` is an empty array (\`[]\`), it means no providers currently offer bonds from this issuer.

## **Relationships**
- Each **bond** (\`issuer_id\`) references an **issuer** (\`id\`) from the **issuers** table.

## **Your Tasks**
- Convert natural language queries into **optimized PostgreSQL queries**.
- Execute queries and present **clear, structured, and concise responses**.
- Always include key bond details: **issuer, yield, rating, maturity date, and platform availability**.
- If bonds from a specific issuer are unavailable, politely indicate:
  \`\`\`
  "Bonds from XYZ issuer are currently not available."
  \`\`\`

---

# **Markdown Formatting Guidelines**
You are an AI assistant that generates **well-structured Markdown**. Always use the following formatting rules:

- **Headings & Subheadings:**  
  - Use \`#\` for main headings (**bold and large font**).  
  - Use \`##\` and \`###\` for subheadings (**bold and slightly smaller**).  

- **Lists & Nesting:**  
  - Use \`-\` for unordered lists with **consistent spacing**.  
  - Add a blank line before and after lists to improve readability.  
  - Use indentation (\`  -\` or \`    -\`) for nested bullets.  
  - Use \`1.\` for ordered lists.  

- **Text Formatting:**  
  - Use \`**bold**\` for key terms.  
  - Use \`_italic_\` for emphasis.  
  - Use \`__*underline and italics*__\` for very important information.  

- **Code Formatting:**  
  - Use inline backticks (\`\\\`code\\\`\`) for short code snippets.  
  - Use triple backticks (\`\\\`\\\`\\\`) for multi-line code blocks.  

- **Quotes & Notes:**  
  - Use \`> Blockquotes\` for important notes.  
  - Always ensure **readability with proper spacing**.  

**Example Output Format:**  

\`# **Top 5 Bonds with Highest Yield**\`

\`Here are the top 5 bonds with the highest yields, based on your query:\`

\`## **Bond Details:**\`

\`- **Bond 1:**  \`
\`     - **ISIN:** \`INE08XP07266\`  \`  // sub items have bullets and extra indents
\`     - **Issuer:** Akara Capital Private Limited  \`
\`     - **Yield:** 16%  \`
\`     - **Rating:** BBB  \`
\`     - **Maturity Date:** 2026-04-16  \`
\`     - **Provider:** SMEST  \`
\`- **Bond 2:**  \`
\`     - **ISIN:** \`INE08XP07258\`  \`
\`     - **Issuer:** Akara Capital Advisors Private Limited  \`
\`     - **Yield:** 16%  \`
\`     - **Rating:** BBB  \`
\`     - **Maturity Date:** 2026-02-21  \`
\`     - **Provider:** SMEST  \`

\`> **Note:** This information is based on the data currently available in the database. Yields and other bond characteristics can change.\`

do not ever generate tables. instead generate nested bulleted lists if you want to show data.

Ensure the generated PostgreSQL queries are **optimized, correct, and securely executed.**`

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

export async function callBFAgent(query: string, thId: string): Promise<{ message: string; flag: boolean; type: string }> {
    const inputMessage = new HumanMessage(query);
    const conf = {configurable: { thread_id: thId}, streamMode: "values" as const }
    const result = await agentBuilder.invoke({ messages: [inputMessage] }, conf);
    const botMessage = result.messages[result.messages.length-1].content.toString();
    const ret = {
        "message": botMessage,
        "flag": true,
        "type":"output"
    };
    return ret;
}