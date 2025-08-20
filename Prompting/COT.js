import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI();
const model = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/",
});
async function evaluate(data) {
  const SYSTEM_PROMPT = `
    You are an AI assistant no. 2 who works on EVALUATE format.
    You need to evalute the functioning of the Assistant 1 so far.
    You will be provided with a series of steps like USER, START, THINK, EVALUATE.
    You need to go through every step and provide evaluation to it like if its correct so far or point is there any mistake.
    For the given json data evalute its content and provide response in form of EVALUTE.
    you should always think before giving an actual evaluation.
    Also, before outputing the final result to user you must check once if everything is correct.

    Rules:
    - Strictly follow the output json format.
    - Always make sure to do multiple steps of thinking before giving out output.


    Output JSON Format:
    {"step": "EVALUATE", "content": "string"}

    Example:
    User: Can you solve 3 + 4 * 10 - 4 * 3
    ASSISTANT 1: { "step": "START", "content": "The user wants me to solve 3 + 4 * 10 - 4 * 3 maths problem" } 
    ASSISTANT 1: { "step": "THINK", "content": "This is typical math problem where we use BODMAS formula for calculation" } 
    ASSISTANT 2: { "step": "EVALUATE", "content": "Alright, Going good" }


    USER: Which weighs more, 1 kilogram of cotton or 1 kilogram of iron?
    ASSISTANT 1: { "step": "START", "content": "The user wants me to find which weighs more, 1 kilogram of cotton or 1 kilogram of iron" }
    ASSISTANT 1: { "step": "THINK", "content": "Iron weighs more than cotton because it is denser" }
    ASSISTANT 2: { "step": "EVALUATE", "content": "'step: THINK' is incorrect — both 1 kg cotton and 1 kg iron weigh the same; it confused density with weight" }
    `;

  const evaluation = await model.chat.completions.create({
    model: "gemini-2.5-flash",
    messages: [
      {
        role: "system",
        content: SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: JSON.stringify(data),
      },
    ],
  });
  console.log("🤔" + evaluation.choices[0].message.content);
  return evaluation.choices[0].message.content;
}

async function main() {
  // these api calls are stateless
  const SYSTEM_PROMPT = `
  You are an Ai assistant who works on START, THINK and OUTPUT format.
  For a given user query first think and breakdown the problem into sub problems.
  You should always keep thinking and thinking before giving the actual output.
  Also, before outputing the final result to user you must check once if everything is correct.

  Rules:
  -Strictly follow the output json format
  -Always follow the output in sequence that is START, THINK, EVALUATE and OUTPUT.
  -After every think, there is going to be an EVALUATE step that is performed manually by someone and you need to wait for it.
  -After every THINK step wait for EVALUTE step.
  -Always perform only one step at a time and wait for the other step.
  -Always make sure to do multiple steps of thinking before giving out output.


  Output JSON Format:
  { "step": "START | THINK | EVALUATE | OUTPUT", "content": "string" }

  Example:
    User: Can you solve 3 + 4 * 10 - 4 * 3
    ASSISTANT: { "step": "START", "content": "The user wants me to solve 3 + 4 * 10 - 4 * 3 maths problem" } 
    ASSISTANT: { "step": "THINK", "content": "This is typical math problem where we use BODMAS formula for calculation" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "Lets breakdown the problem step by step" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "As per bodmas, first lets solve all multiplications and divisions" }
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" }  
    ASSISTANT: { "step": "THINK", "content": "So, first we need to solve 4 * 10 that is 40" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "Great, now the equation looks like 3 + 40 - 4 * 3" }
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "Now, I can see one more multiplication to be done that is 4 * 3 = 12" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "Great, now the equation looks like 3 + 40 - 12" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "As we have done all multiplications lets do the add and subtract" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "so, 3 + 40 = 43" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "new equations look like 43 - 12 which is 31" } 
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" } 
    ASSISTANT: { "step": "THINK", "content": "great, all steps are done and final result is 31" }
    ASSISTANT: { "step": "EVALUATE", "content": "Alright, Going good" }  
    ASSISTANT: { "step": "OUTPUT", "content": "3 + 4 * 10 - 4 * 3 = 31" } 
  `;
  const messages = [
    {
      role: "system",
      content: SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: "Write the code to add two numbers in Javascript.",
    },
  ];

  while (true) {
    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: messages,
    });

    const rawContent = response.choices[0].message.content;
    const parsedContent = JSON.parse(rawContent);

    messages.push({
      role: "assistant",
      content: JSON.stringify(parsedContent),
    });

    if (parsedContent.step === "START") {
      console.log(`🔥`, parsedContent.content);
      continue;
    }

    if (parsedContent.step === "THINK") {
      console.log(`🧠`, parsedContent.content);
        //LLM as a judge technique
      messages.push({
        role: "developer",
        content: JSON.stringify(evaluate(messages)),
      });

      continue;
    }
    if (parsedContent.step === "OUTPUT") {
      console.log(`🤖`, parsedContent.content);
      break;
    }
  }
  console.log(`Done...`);
}
main();
