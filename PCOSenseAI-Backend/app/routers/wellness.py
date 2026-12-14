from fastapi import APIRouter, Depends
from typing import Dict, Any, List
from app.routers.auth import get_current_user

router = APIRouter(prefix="/api/wellness", tags=["Wellness"], dependencies=[Depends(get_current_user)])

@router.get("/nutrition", response_model=Dict[str, Any])
def get_nutrition_guide(phenotype: str = "Classic"):
    # Tailor based on phenotype focus
    low_carb_focus = "Classic" in phenotype or "Hyperandrogenic" in phenotype
    
    return {
        "macros": {
            "carbs": 30 if low_carb_focus else 40,
            "protein": 30,
            "fat": 40 if low_carb_focus else 30
        },
        "guideline": "High-protein, moderate healthy-fat, low-glycemic indexing plan" if low_carb_focus else "Balanced anti-inflammatory nutritional layout",
        "recommended_foods": [
            {"category": "Proteins", "items": ["Wild salmon", "Pasture-raised eggs", "Organic chicken breast", "Tempeh"]},
            {"category": "Fats", "items": ["Avocado", "Extra virgin olive oil", "Walnuts", "Chia seeds"]},
            {"category": "Fibers", "items": ["Broccoli", "Spinach", "Lentils", "Blackberries", "Quinoa"]}
        ],
        "supplements": [
            {
                "name": "Myo-Inositol & D-Chiro (40:1)",
                "dosage": "4,000 mg daily",
                "purpose": "Improves insulin signal pathways, lowers free androgens, and restores regular ovulation."
            },
            {
                "name": "Omega-3 Fish Oil",
                "dosage": "2,000 mg daily",
                "purpose": "Addresses chronic sub-clinical systemic inflammation and improves lipid metrics."
            },
            {
                "name": "Vitamin D3 + K2",
                "dosage": "5,000 IU daily",
                "purpose": "Corrects systemic deficiency, supports cellular thyroid pathways, and helps clear insulin resistance."
            }
        ]
    }

@router.get("/activity", response_model=Dict[str, Any])
def get_activity_guide(cycle_phase: str = "Follicular"):
    # Adapt based on ovarian phases
    if cycle_phase == "Menstrual":
        recommendations = [
            "Prioritize deep restorative yoga, gentle stretching, and steady-state walks.",
            "Focus on mobility and lower-back relief routines.",
            "Keep workouts low-impact to allow natural uterine clearing and minimize structural fatigue."
        ]
        target = "Low-intensity recovery"
    elif cycle_phase == "Follicular":
        recommendations = [
            "Perfect phase for heavy progressive strength training and resistance layouts.",
            "Estrogen is climbing; muscle recovery and hypertrophy capacity are at peak.",
            "Schedule challenging full-body compound lifts (squats, deadlifts)."
        ]
        target = "High-load hypertrophy training"
    elif cycle_phase == "Ovulatory":
        recommendations = [
            "Energy levels are at their maximum limit. Ideal for peak athletic testing and high-power sprints.",
            "Incorporate a mix of heavy lifts and short, explosive aerobic circuits.",
            "Ensure extensive joint warmups as elevated estrogen slightly alters tendon compliance."
        ]
        target = "Peak dynamic power output"
    else:  # Luteal
        recommendations = [
            "Progesterone is dominant. Transition towards longer, lower-intensity cardio (LISS) and slow resistance flows.",
            "Focus on systemic endurance rather than high-intensity explosive bursts.",
            "Integrate extensive warmdowns to support cellular cortisol clearing."
        ]
        target = "Endurance & active aerobic recovery"
        
    return {
        "phase": cycle_phase,
        "intensity_target": target,
        "guidelines": recommendations,
        "weekly_schedule": [
            {"day": "Monday", "workout": "Restorative Flow" if cycle_phase == "Menstrual" else "Lower Body Strength"},
            {"day": "Wednesday", "workout": "Light Walk" if cycle_phase == "Menstrual" else "Upper Body Strength"},
            {"day": "Friday", "workout": "Yin Yoga" if cycle_phase == "Menstrual" else "Full Body Conditioning"}
        ]
    }

@router.get("/lifestyle", response_model=Dict[str, Any])
def get_lifestyle_guide():
    return {
        "sleep_target": "7.5 to 8.5 Hours",
        "circadian_hacks": [
            "Expose eyes to natural sunlight within 15 minutes of waking to set cortisol curve.",
            "Avoid blue light exposure for 90 minutes before bedtime.",
            "Maintain a cool, dark sleep sanctuary (target: 65-68°F)."
        ],
        "stress_management": {
            "daily_minimum": "10 minutes",
            "practices": ["4-7-8 Deep box breathing", "Journaling cortisol triggers", "Nature walks (non-exercise)"]
        }
    }
