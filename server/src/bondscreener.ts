export async function callBSAgent(query:string): Promise<{ message: string; flag: boolean; output: any[]; type: string, botMessage: string }> {
    return {
        "message":"this is the bond screener agent",
        "output": [],
        "flag": false,
        "type": "output",
        "botMessage": ""
    }
}