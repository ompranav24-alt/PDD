import os
from fastapi import APIRouter, Depends, HTTPException
from app.routers.auth import get_current_user
from app.schemas import ChatConversation, ChatMessage
from typing import List

router = APIRouter(prefix="/api", tags=["Chat"], dependencies=[Depends(get_current_user)])

# ── Canned Offline Mocks ──────────────────────────────────────────────
MOCK_RESPONSES = {
    "default": "Great question! Based on your report, I recommend discussing this with your endocrinologist or gynecologist for personalized guidance. Is there a specific result in your profile (like testosterone, insulin, or LH/FSH) you would like to explore? 💜",
    
    "ratio": "Your LH:FSH ratio of 2.8 is elevated (optimal ratio is ~1:1). This indicates that your pituitary gland is secreting disproportionately higher Luteinizing Hormone, which blocks follicles from maturing and disrupts regular ovulation.",
    
    "testosterone": "Your free testosterone is elevated at 82 pg/mL (normal ranges are generally < 50 pg/mL). High free androgens stimulate excess follicular division but prevent a dominant egg from releasing, contributing to both physical symptoms (acne, hair thinning) and missed cycles.",
    
    "inositol": "Yes! Inositol—specifically Myo-Inositol combined with D-Chiro Inositol in a 40:1 ratio (usually 2g to 4g daily)—is highly recommended. Clinical trials show it mimics insulin actions, dramatically lowering your ovarian androgen production and helping restore ovulation naturally.",
    
    "doctor": "When talking to your doctor, you can frame it like this: 'Based on my PCOSense analysis, I present Phenotype A with elevated LH:FSH (2.8), high free testosterone (82 pg/mL), and early insulin resistance (HOMA-IR 3.4). I'd like to discuss if I'm a candidate for inositol therapy, cyclic progesterone, or metformin.' Bring this PDF!",
    
    "food": "Prioritize high-fiber low-glycemic foods: avocado, wild salmon, extra virgin olive oil, walnuts, lentils, and leafy greens. Pair all carbs with fats + proteins to buffer blood sugar spikes, which stops the ovaries from producing immediate bursts of excess testosterone.",
    
    "vitamin": "Your Vitamin D is deficient at 18 ng/mL. Studies show that low vitamin D directly worsens insulin resistance and reduces fertility in PCOS. Supplementing with 2000-5000 IU daily of D3 combined with K2 for absorption is highly beneficial."
}

def get_mock_response(query: str) -> str:
    lower_query = query.lower()
    if any(k in lower_query for k in ["lh", "fsh", "ratio", "pituitary"]):
        return MOCK_RESPONSES["ratio"]
    if any(k in lower_query for k in ["testosterone", "androgen", "acne", "hair"]):
        return MOCK_RESPONSES["testosterone"]
    if any(k in lower_query for k in ["inositol", "supplement", "myo"]):
        return MOCK_RESPONSES["inositol"]
    if any(k in lower_query for k in ["doctor", "gyneco", "talk", "physician", "metformin"]):
        return MOCK_RESPONSES["doctor"]
    if any(k in lower_query for k in ["diet", "food", "eat", "carb", "meal", "nutrition"]):
        return MOCK_RESPONSES["food"]
    if any(k in lower_query for k in ["vitamin", "vit d", "d3", "deficient"]):
        return MOCK_RESPONSES["vitamin"]
    return MOCK_RESPONSES["default"]

# ── Gemini Live Integration ───────────────────────────────────────────
def call_gemini(api_key: str, prompt: str, history: List[ChatMessage]) -> str:
    try:
        from google import genai
        from google.genai import types
        
        client = genai.Client(api_key=api_key)
        
        # Format conversation history using the new SDK types
        contents = []
        for msg in history:
            role = "user" if msg.role == "user" else "model"
            contents.append(
                types.Content(
                    role=role,
                    parts=[types.Part.from_text(text=msg.content)]
                )
            )
            
        # Append current enriched user prompt
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=prompt)]
            )
        )
        
        # Call generate_content on models service using Client
        response = client.models.generate_content(
            model='gemini-3.1-flash-lite',
            contents=contents
        )
        return response.text
    except Exception as e:
        print(f"⚠️ Gemini API Call failed: {e}")
        return ""

# ── OpenAI Live Integration ───────────────────────────────────────────
def call_openai(api_key: str, prompt: str, history: List[ChatMessage]) -> str:
    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
        
        messages = [{"role": "system", "content": "You are PCOSense AI, a compassionate and expert clinical education companion. Answer the user's questions about their PCOS analysis using simple, supportive, and scientifically grounded terms. Do not issue definitive medical treatments."}]
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": prompt})
        
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=messages,
            max_tokens=350,
            temperature=0.7
        )
        return response.choices[0].message.content
    except Exception as e:
        print(f"⚠️ OpenAI API Call failed: {e}")
        return ""

@router.post("/chat", response_model=ChatMessage)
def chat_with_ai(convo: ChatConversation):
    user_msg = convo.message.strip()
    if not user_msg:
        raise HTTPException(status_code=400, detail="Message cannot be blank")
        
    # Check for live API keys
    gemini_key = os.getenv("GEMINI_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")
    
    system_instruction = (
        "You are PCOSense AI, a compassionate clinical educational companion for women managing PCOS.\n"
        "Reference their metrics if provided: e.g. Free Testosterone is 82 pg/mL (high), LH:FSH is 2.8 (high), HOMA-IR is 3.4 (elevated), Vitamin D is 18 ng/mL (deficient).\n"
        "Provide direct, supportive, and medically sound advice. Keep answers clear, brief, and structured.\n"
        "FORMATTING RULES:\n"
        "- Use standard Markdown formatting to structure your response beautifully.\n"
        "- Use double asterisks (`**bold**`) to highlight key terms, metrics, or recommendations.\n"
        "- Use section headings (`## Heading`) to structure different topics or categories.\n"
        "- Use clear bulleted lists (`- Item`) for lists of recommendations, foods, or supplements.\n"
        "- Ensure paragraphs are well-spaced with a single empty line between them for an editorial, modern mobile presentation."
    )
    
    # Enrich user prompt with context if available
    enriched_prompt = user_msg
    if convo.patient_context:
        ctx = convo.patient_context
        # Build a highly detailed, clinical dossier prompt
        context_parts = [
            "=== PATIENT LAB REPORT DOSSIER ===",
            f"Name: {ctx.get('name', 'Patient')}",
            f"Age: {ctx.get('age', 'N/A')}",
            f"Likely Phenotype: Type {ctx.get('phenotype', 'Classic')}",
            f"PCOS Risk Score: {ctx.get('riskScore', 'N/A')}%",
            f"Cycle Info: Day {ctx.get('cycleDay', 'N/A')} ({ctx.get('cyclePhase', 'N/A')})"
        ]
        
        if ctx.get('hormones'):
            context_parts.append(f"Hormone & Blood Values: {ctx.get('hormones')}")
        if ctx.get('rotterdam'):
            context_parts.append(f"Rotterdam Criteria Status: {ctx.get('rotterdam')}")
        if ctx.get('contributors'):
            context_parts.append(f"Risk Contributors: {ctx.get('contributors')}")
        if ctx.get('differentials'):
            context_parts.append(f"Differentials & Clinical Notes: {ctx.get('differentials')}")
        if ctx.get('management'):
            context_parts.append(f"Recommended Management Plan:\n{ctx.get('management')}")
            
        context_parts.append("===================================")
        context_str = "\n".join(context_parts)
        
        enriched_prompt = (
            f"Use the following Patient Lab Report Dossier to answer the user's questions accurately and compassionately.\n\n"
            f"{context_str}\n\n"
            f"User Question: {user_msg}"
        )
        
    # 1. Attempt Gemini
    if gemini_key:
        ai_reply = call_gemini(gemini_key, f"{system_instruction}\n\n{enriched_prompt}", convo.history)
        if ai_reply:
            return ChatMessage(role="assistant", content=ai_reply.strip())
            
    # 2. Attempt OpenAI
    if openai_key:
        ai_reply = call_openai(openai_key, enriched_prompt, convo.history)
        if ai_reply:
            return ChatMessage(role="assistant", content=ai_reply.strip())
            
    # 3. Fallback to Canned Mock Response Engine
    mock_reply = get_mock_response(user_msg)
    return ChatMessage(role="assistant", content=mock_reply)
