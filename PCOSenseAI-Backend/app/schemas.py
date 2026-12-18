from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

# ── Lab Report Upload Schemas ───────────────────────────────────────────
class LabDataUpload(BaseModel):
    patient_name: str = Field(..., example="Aanya Sharma")
    patient_age: int = Field(..., example=26)
    cycle_day: int = Field(..., example=8)
    cycle_phase: str = Field(..., example="Follicular")
    
    # Hormone Metrics
    lh: float = Field(..., description="Luteinizing Hormone (mIU/mL)", example=14.3)
    fsh: float = Field(..., description="Follicle Stimulating Hormone (mIU/mL)", example=5.1)
    free_testosterone: float = Field(..., description="Free Testosterone (pg/mL)", example=82.0)
    
    # Metabolic / Blood Metrics
    fasting_insulin: float = Field(..., description="Fasting Insulin (uIU/mL)", example=16.5)
    fasting_glucose: float = Field(..., description="Fasting Glucose (mg/dL)", example=95.0)
    vitamin_d: float = Field(..., description="Vitamin D (ng/mL)", example=18.0)
    
    # Genomic Flags
    has_fshr_mut: bool = Field(default=False, description="FSHR gene mutation variant detected", example=True)
    has_ins_mut: bool = Field(default=False, description="INS gene mutation variant detected", example=True)

    # Optional Extended Multi-Omics Labs & SNPs
    total_testosterone: Optional[float] = None
    shbg: Optional[float] = None
    estradiol: Optional[float] = None
    amh: Optional[float] = None
    dheas: Optional[float] = None
    hba1c: Optional[float] = None
    triglycerides: Optional[float] = None
    hdl: Optional[float] = None
    cortisol: Optional[float] = None
    ohp17: Optional[float] = None
    snp_genotypes: Optional[Dict[str, str]] = None

# ── Response / Output Schemas ──────────────────────────────────────────
class PatientInfo(BaseModel):
    name: str
    age: int

class ContributorItem(BaseModel):
    name: str
    status: str       # "high", "low", "optimal", "normal"
    value: str

class DiagnosticMetrics(BaseModel):
    lh: float
    fsh: float
    lh_fsh_ratio: float
    free_testosterone: float
    fasting_insulin: float
    fasting_glucose: float
    homa_ir: float
    vitamin_d: float
    has_fshr_mut: bool
    has_ins_mut: bool
    total_testosterone: Optional[float] = None
    shbg: Optional[float] = None
    estradiol: Optional[float] = None
    amh: Optional[float] = None
    dheas: Optional[float] = None
    hba1c: Optional[float] = None
    triglycerides: Optional[float] = None
    hdl: Optional[float] = None
    cortisol: Optional[float] = None
    ohp17: Optional[float] = None
    snp_genotypes: Optional[Dict[str, str]] = None

class ManagementArea(BaseModel):
    area: str         # "Nutrition", "Activity", "Lifestyle"
    icon: str         # lucide icon name e.g., "salad", "activity", "moon"
    items: List[str]

class AnalysisResponse(BaseModel):
    patient: PatientInfo
    cycleDay: int
    cyclePhase: str
    riskScore: int
    riskTier: str
    phenotype: str
    diagnostics: DiagnosticMetrics
    contributors: List[ContributorItem]
    management: List[ManagementArea]
    disclaimer: str
    ml_insights: Optional[Dict[str, Any]] = None

# ── Chat Support Schemas ───────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str         # "user" or "assistant"
    content: str

class ChatConversation(BaseModel):
    history: List[ChatMessage]
    message: str
    patient_context: Optional[Dict[str, Any]] = None
