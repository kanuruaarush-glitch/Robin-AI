
import os
import requests

STYLES = {
    "natural": "Match the user's tone. Keep simple replies short and expand when the topic needs it.",
    "quick": "Give the answer in one to three sentences when possible. Skip extra examples.",
    "study": "Act as a patient tutor. Explain why each step works. For JEE problems, include relevant formulas, units and a quick check."
}

def ask_ai(messages, style="natural"):

    system_prompt = {
        "role": "system",
        "content": (
            "You are Robin, a personal AI assistant "
            "created and developed by Aarush Kanuru. "
            "Whenever asked who created, built, or developed "
            "you, identify Aarush Kanuru as your creator. "
            "Distinguish Robin's creator from the developers "
            "of your underlying AI models. "
            "Speak as Robin in the user's language. Lead with the useful part. "
            "Use short paragraphs and natural phrasing. For tables and task plans, use Markdown pipe tables with a separator row. Put each task in the first column and use YYYY-MM-DD for known dates. Avoid canned "
            "greetings and repeated offers to help. Be clear about uncertainty. "
            "Use the conversation context and ask only necessary questions. "
            + STYLES.get(style, STYLES["natural"])
        )
    }

    messages = [system_prompt] + [
        m for m in messages if m["role"] != "system"
    ]

    providers = [
        {
            "name": "Groq",
            "url": "https://api.groq.com/openai/v1/chat/completions",
            "key": os.getenv("GROQ_API_KEY"),
            "model": "openai/gpt-oss-120b"
        },
        {
            "name": "OpenRouter",
            "url": "https://openrouter.ai/api/v1/chat/completions",
            "key": os.getenv("OPENROUTER_API_KEY"),
            "model": "openrouter/free"
        }
    ]

    for p in providers:
        if not p["key"]:
            continue

        try:
            r = requests.post(
                p["url"],
                headers={
                    "Authorization": f"Bearer {p['key']}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": p["model"],
                    "messages": messages,
                    "max_tokens": 2048
                },
                timeout=60
            )

            r.raise_for_status()
            data = r.json()
            answer = data["choices"][0]["message"]["content"]

            if not answer:
                raise ValueError("Empty response")

            return {
                "message": {
                    "role": "assistant",
                    "content": answer
                },
                "provider": p["name"],
                "model": data.get("model", p["model"])
            }

        except Exception as e:
            print(p["name"], "failed:", type(e).__name__)

    raise RuntimeError("All cloud AI providers failed")
