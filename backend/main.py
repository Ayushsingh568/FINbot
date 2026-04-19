from pathlib import Path
import pickle

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


ROOT_DIR = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT_DIR / "finbot_model.pkl"
COLUMNS_PATH = ROOT_DIR / "model_columns.pkl"


class PredictionInput(BaseModel):
    age: int = Field(ge=18, le=100)
    monthly_income_usd: float = Field(gt=0)
    monthly_expenses_usd: float = Field(ge=0)
    loan_amount_usd: float = Field(ge=0)
    loan_term_months: int = Field(ge=1)
    monthly_emi_usd: float = Field(ge=0)
    loan_interest_rate_pct: float = Field(ge=0, le=100)
    credit_score: int = Field(ge=300, le=900)


class PredictionOutput(BaseModel):
    savings_level: str
    recommendation: str
    debt_to_income_ratio: float
    savings_to_income_ratio: float
    confidence: float | None = None


def recommendation(level: str) -> str:
    if level == "Low":
        return "Reduce discretionary spending and prioritize emergency savings."
    if level == "Medium":
        return "Savings are stable. Consider SIP investments for long-term growth."
    return "Excellent savings. You can diversify into mutual funds and goal-based plans."


def load_artifacts() -> tuple[object, list[str]]:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Missing model file: {MODEL_PATH}")
    if not COLUMNS_PATH.exists():
        raise FileNotFoundError(f"Missing model columns file: {COLUMNS_PATH}")

    with MODEL_PATH.open("rb") as model_file:
        model = pickle.load(model_file)

    with COLUMNS_PATH.open("rb") as columns_file:
        model_columns = pickle.load(columns_file)

    return model, model_columns


app = FastAPI(title="FinBot API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model, model_columns = load_artifacts()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/predict", response_model=PredictionOutput)
def predict(payload: PredictionInput) -> PredictionOutput:
    debt_to_income_ratio = (
        payload.monthly_emi_usd / payload.monthly_income_usd
        if payload.monthly_income_usd > 0
        else 0
    )
    savings_to_income_ratio = (
        (payload.monthly_income_usd - payload.monthly_expenses_usd)
        / payload.monthly_income_usd
        if payload.monthly_income_usd > 0
        else 0
    )

    input_dict = {
        "age": payload.age,
        "monthly_income_usd": payload.monthly_income_usd,
        "monthly_expenses_usd": payload.monthly_expenses_usd,
        "loan_amount_usd": payload.loan_amount_usd,
        "loan_term_months": payload.loan_term_months,
        "monthly_emi_usd": payload.monthly_emi_usd,
        "loan_interest_rate_pct": payload.loan_interest_rate_pct,
        "debt_to_income_ratio": debt_to_income_ratio,
        "credit_score": payload.credit_score,
        "savings_to_income_ratio": savings_to_income_ratio,
    }

    input_df = pd.DataFrame([input_dict])
    for column in model_columns:
        if column not in input_df.columns:
            input_df[column] = 0
    input_df = input_df[model_columns]

    try:
        prediction = model.predict(input_df)[0]
        confidence = None
        if hasattr(model, "predict_proba"):
            probabilities = model.predict_proba(input_df)[0]
            confidence = float(max(probabilities))
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {error}") from error

    return PredictionOutput(
        savings_level=str(prediction),
        recommendation=recommendation(str(prediction)),
        debt_to_income_ratio=round(debt_to_income_ratio, 4),
        savings_to_income_ratio=round(savings_to_income_ratio, 4),
        confidence=round(confidence, 4) if confidence is not None else None,
    )
