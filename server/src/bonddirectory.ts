export async function callBDAgent(query:string): Promise<{ message: string; flag: boolean; output: any[]; type: string, botMessage: string }> {
    return {
        "message":"this is the bond directory agent",
        "output": [],
        "flag": false,
        "type": "output",
        "botMessage":""
    }
}