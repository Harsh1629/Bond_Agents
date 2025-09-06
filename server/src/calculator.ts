export async function callCalcAgent(query:string): Promise<{ message: string; flag: boolean; output: any[]; type: string, botMessage: string }> {
    return {
        "message":"this is the yield calculator agent",
        "output": [],
        "flag": false,
        "type": "output",
        "botMessage":""
    }
}