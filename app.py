import streamlit as st
import pickle
import pandas as pd


model = pickle.load(open("finbot_model.pkl", "rb"))

model_columns = pickle.load(open("model_columns.pkl", "rb"))


def recommendation(level):

    if level == "Low":
        return "Reduce expenses and avoid unnecessary loans."

    elif level == "Medium":
        return "Savings are stable. Consider SIP investments."

    else:
        return "Excellent savings. Consider mutual funds."


st.title("FinBot - ML Personal Finance Advisor")


st.write("Enter your financial details")


age = st.number_input("Age")

income = st.number_input("Monthly Income")

expenses = st.number_input("Monthly Expenses")

loan_amount = st.number_input("Loan Amount")

loan_term = st.number_input("Loan Term (Months)")

emi = st.number_input("Monthly EMI")

interest = st.number_input("Interest Rate")

debt_ratio = st.number_input("Debt to Income Ratio")

credit_score = st.number_input("Credit Score")

savings_ratio = st.number_input("Savings to Income Ratio")


if st.button("Predict Savings Level"):

    input_dict = {
        'age': age,
        'monthly_income_usd': income,
        'monthly_expenses_usd': expenses,
        'loan_amount_usd': loan_amount,
        'loan_term_months': loan_term,
        'monthly_emi_usd': emi,
        'loan_interest_rate_pct': interest,
        'debt_to_income_ratio': debt_ratio,
        'credit_score': credit_score,
        'savings_to_income_ratio': savings_ratio
    }


    input_df = pd.DataFrame([input_dict])


    for column in model_columns:

        if column not in input_df.columns:

            input_df[column] = 0


    input_df = input_df[model_columns]


    prediction = model.predict(input_df)[0]


    st.success(f"Savings Level: {prediction}")

    st.write(recommendation(prediction))