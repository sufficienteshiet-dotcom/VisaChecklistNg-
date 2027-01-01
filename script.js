"use strict";

/* ===========================
   DOM ELEMENTS
=========================== */

const landingPage = document.getElementById("landingPage");
const questionPage = document.getElementById("questionPage");
const checklistPage = document.getElementById("checklistPage");

const startBtn = document.getElementById("startBtn");
const backBtn = document.getElementById("backBtn");
const nextBtn = document.getElementById("nextBtn");
const restartBtn = document.getElementById("restartBtn");

const questionTitle = document.getElementById("questionTitle");
const questionDescription = document.getElementById("questionDescription");
const questionOptions = document.getElementById("questionOptions");

const questionNumber = document.getElementById("questionNumber");
const progressFill = document.getElementById("progressFill");

const generatedChecklist = document.getElementById("generatedChecklist");

const paymentPage = document.getElementById("paymentPage");

const dependantIntroPage =
    document.getElementById("dependantIntroPage");

const dependantIntroOkBtn =
    document.getElementById("dependantIntroOkBtn");

const dependantIntroBackBtn =
    document.getElementById("dependantIntroBackBtn");
    
const paymentBackBtn = document.getElementById("paymentBackBtn");

const summaryVisa = document.getElementById("summaryVisa");

const summaryApplicant = document.getElementById("summaryApplicant");

const summaryPrice = document.getElementById("summaryPrice");

const payBtn = document.getElementById("payBtn");

const customerName = document.getElementById("customerName");
const customerEmail = document.getElementById("customerEmail");

const PAYSTACK_PUBLIC_KEY = "pk_test_d52a0823e7264219b461543bb3ee923a7384cad7";

/* ===========================
   QUESTION ENGINE
=========================== */

let currentQuestion = 0;

const answers = {};

let insertedQuestion = null;

let branchHistory = [];

let dedActive = false;
let dedQuestionIndex = 0;
let dedRoute = null;

function isGovernmentSponsoredDependantRoute() {

    const dedGovernmentRoute = (
        (
            answers.dedGovernmentSponsored ===
                "Yes, fully sponsored by the government"
            ||
            answers.dedGovernmentSponsored ===
                "Yes, partly sponsored by the government"
        )
        &&
        answers.dedGovernmentCourseLength === "Yes"
    );

    // Also true if Main questionnaire says official sponsorship,
    // even if DED government route failed.
    // Official sponsorship includes government, university,
    // international company, or recognised organisation.
    const mainOfficialSponsorship =
        answers.funding ===
        "I have official financial sponsorship (e.g. government, international company, university, or recognised organisation)";

    return dedGovernmentRoute || mainOfficialSponsorship;

}

let dependantActive = false;
let dependantQuestionIndex = 0;

let childrenActive = false;
let childrenQuestionIndex = 0;
let currentChildIndex = 1;
let totalChildrenCount = 1;
let childrenHistory = [];
let dependantHistory = [];
let dependantEligible = false;

 const ecctisQuestion = {

    id: "ecctis",

    title: "Do you have an Ecctis reference confirming your qualification meets UKVI requirements?",

    description:
        "This is usually required if you are relying on a degree taught in English to satisfy the UK Student Visa English language requirement.",

    options: [

        "Yes",

        "No"

    ]

};

const fundingCombinationQuestion = {

    id: "fundingCombination",

    title: "Which funding combination best describes your situation?",

    description: "Select the option that best matches how your studies will be funded.",

    options: [

    "Self + Parent(s)/Legal Guardian",

    "Self + Student Loan",

    "Self + Official Financial Sponsor",

    "Parent(s)/Legal Guardian + Student Loan",

    "Parent(s)/Legal Guardian + Official Financial Sponsor",

    "Student Loan + Official Financial Sponsor",

    "Self + Parent(s)/Legal Guardian + Student Loan",

    "Self + Parent(s)/Legal Guardian + Official Financial Sponsor",

    "Self + Student Loan + Official Financial Sponsor",

    "Parent(s)/Legal Guardian + Student Loan + Official Financial Sponsor",

    "Self + Parent(s)/Legal Guardian + Student Loan + Official Financial Sponsor"

]

};

const dependantEligibilityQuestions = [
    {
    id: "dedGovernmentSponsored",
    title: "Are you receiving a scholarship or sponsorship from a national government for your studies in the UK?",
    description:
        "A qualifying government scholarship or sponsorship can make you eligible to bring dependants if you are studying a full-time course that lasts 6 months or longer. The sponsorship does not have to cover all of your tuition and living costs.",
    options: [
        "Yes, fully sponsored by the government",
        "Yes, partly sponsored by the government",
        "No",
        "Not sure"
    ]
},

    {
        id: "dedGovernmentCourseLength",
        title: "Is your full-time course 6 months or longer?",
        description: "A government-sponsored Student may be eligible to bring dependants if the full-time course lasts 6 months or longer.",
        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },

    {
        id: "dedPostgraduateLevel",
        title: "Is your course at postgraduate level (RQF level 7 or above)?",
        description: "For the postgraduate route, the course must be at postgraduate level (RQF level 7 or above).",
        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },

    {
        id: "dedPostgraduateLength",
        title: "Is your full-time postgraduate course 9 months or longer?",
        description: "The postgraduate route requires a full-time postgraduate course lasting 9 months or longer.",
        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },

    {
        id: "dedPostgraduateType",
        title: "What does your CAS say about your postgraduate course?",
        description: "For courses starting on or after 1 January 2024, the provider must confirm that the course is a PhD or other doctoral qualification, or a research-based higher degree.",
        options: [
            "PhD or other doctoral qualification",
            "Research-based higher degree",
            "Other / taught course",
            "I'm not sure"
        ]
    }
];

function startDependantEligibilityDetermination() {

    dedActive = true;

    dedQuestionIndex = 0;

    dedRoute = null;

    renderQuestion();

}

function startDependantQuestionnaire() {

    dependantActive = true;

    dependantQuestionIndex = 0;

    renderQuestion();

}

const questions = [

{
    id: "visaRoute",

    title: "Which UK visa are you applying for?",

    description: "",

    options: [

        "Student Visa",

        "Skilled Worker Visa",

        "Health and Care Worker Visa"

    ]

},

{
    id: "mainAge",
    title: "How old are you now?",
    description: "If you are 16-17, you will need parental consent and proof of care. This also helps us check dependants eligibility.",
    options: [
        "16 - 17",
        "18 or older"
    ]
},

    {
    id: "cas",

    title: "Have you received your Confirmation of Acceptance for Studies (CAS)?",

    description: "Your CAS is issued by your UK education provider and contains important information needed to determine your visa requirements.",

    options: [

      "Yes, I have received my CAS",

      "No, I have not received my CAS"

    ]

  },

{
    id: "mainCourseType",
    title: "What type of course is it?",
    description: "Check your CAS. If your CAS says a degree with foundation year, choose Degree.",
    options: [
        "Degree (including a degree with foundation year)",
        "Foundation / A-levels / College course only"
    ]
},

{
    id: "family",

    title: "Do you want to bring any dependants with you to the UK?",

    description: "",

    options: [
        "No, just me",
        "Yes, my partner",
        "Yes, my child(ren)",
        "Yes, my partner and child(ren)"
    ]
},

{
    id: "english",

    title: "How will you prove your English language ability?",

    description: "Check your CAS and choose the method shown there. Provider assessment is for degree-level study only, for example WAEC/NECO, normal IELTS, another test, or previous study accepted by your provider.",

options: [

  "My education provider assessed me",

  "Approved SELT",

  "Degree taught in English",

  "Not sure"

    ]

},

{
    id: "funding",

    title: "How will your studies be funded?",

    description: "",

    options: [

    "I am funding myself",

    "My Parent(s) or legal Guardian is funding me",

    "I have official financial sponsorship (e.g. government, international company, university, or recognised organisation)",
    
    "I am using a student loan",

    "Combination of funding sources"
    
    ]

},

{
    id: "previousSponsor",

    title: "In the last 12 months, did you complete a UK course that was funded by a Government or international scholarship agency covering both your tuition fees and living costs?",

    description: "Select \"Yes\" only if you completed a course in the UK within the last 12 months and it was funded by a Government or international scholarship agency that covered both your tuition fees and living costs.",

    options: [
        "Yes",
        "No"
    ]
},

{
    id: "atas",

    title: "Does your CAS state that you need an ATAS certificate?",

    description:
        "Check your CAS or your university's instructions if you are unsure.",

    options: [

        "Yes",

        "No",

        "I'm not sure"

    ]

},

{
    id: "nonEnglishDocuments",

    title: "Do you have any supporting documents that are not in English or Welsh?",

    description:
        "Documents not in English or Welsh usually require a certified translation.",

    options: [

        "Yes",

        "No"

    ]

},

];

const dependantSpouseQuestions = [

    {
        id: "dependantRelationship",

        title: "What is the dependant partner's relationship to the main Student?",

        description: "",

        options: [
            "Married",
            "Civil partner",
            "Unmarried partner"
        ]
    },

    {
        id: "marriageCertificate",

        title: "Do you have your marriage certificate?",

        description:
            "Your marriage certificate can be used as evidence of your relationship to the main Student.",

        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },

    {
        id: "civilPartnershipCertificate",

        title: "Do you have your civil partnership certificate?",

        description:
            "Your civil partnership certificate can be used as evidence of your relationship to the main Student.",

        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },

    {
        id: "unmarriedPartnerTwoYears",

        title: "Have you been in a relationship similar to marriage or civil partnership for at least 2 years?",

        description:
            "An unmarried partner must normally have been in a relationship similar to marriage or civil partnership for at least 2 years.",

        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },

    {
        id: "unmarriedRelationshipEvidence",

        title: "What evidence can you provide to demonstrate your relationship?",

        description:
            "Examples include evidence of living together, shared finances, or evidence of your ongoing relationship and commitment.",

        options: [
            "Evidence of living together",
            "Evidence of shared finances",
            "Evidence of ongoing relationship/commitment",
            "Other supporting evidence",
            "A combination of these"
        ]
    },
    
    {
    id: "dependantGovernmentMaintenance",
    title: "Does your financial sponsorship letter confirm that your dependant partner's living costs are covered?",
    description: "Check your sponsorship letter. It should say if it covers your dependant partner as well as you. Most sponsorships cover the student only. Only pick Yes if your letter explicitly says it covers your dependant partner.",
    options: [
        "Yes",
        "No",
        "I'm not sure"
    ]
},
    
        {
        id: "dependantMaintenance",

            title: "How will your dependant partner's required maintenance funds be provided?",
    description: "You may use your partner's own funds, funds provided by the main Student, your student loan, or a combination of these. If you're using a student loan and it covers your dependant partner, choose the student loan option.",
    options: [
        "My partner's own funds",
        "Funds provided by the main Student",
        "My student loan covers my dependant partner",
        "A combination of these"
    ]
    },

{
    id: "dependantNonEnglishDocuments",

        title: "Will any documents you're using to support your dependant application be in a language other than English or Welsh?",

        description: "",

        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    }

];

const dependantChildrenQuestions = [

    {
        id: "childrenCount",

        title: "How many children are applying as dependants?",

        description: "Each child will get their own checklist. We will ask the questions for each child one by one.",

        options: [
            "1",
            "2",
            "3",
            "4",
            "5 or more"
        ]
    },

    {
        id: "childrenCountExact",

        title: "How many children are applying as dependants? Please enter the number.",

        description: "Enter a number from 5 to 10.",

        options: [
            "5",
            "6",
            "7",
            "8",
            "9",
            "10"
        ]
    },

    {
        id: "childAge",

        title: "What is the age of [CHILD]?",

        description: "This determines the TB (tuberculosis) test, and whether we need to check independent life.",

        options: [
            "Under 11",
            "11-15",
            "16-17",
            "18"
        ]
    },
    
        {
        id: "childIndependentPartner",
        question: "Is [CHILD] in a partner relationship or married / in a civil partnership?",
        options: ["No", "Yes"]
    },
    {
        id: "childIndependentLiving",
        question: "Does [CHILD] normally live with you (the main applicant)?",
        options: ["Yes", "Away for full-time education", "Lives with someone else", "Lives elsewhere for another reason"]
    },
    {
        id: "childIndependentLivesWith",
        question: "Who does [CHILD] live with?",
        options: ["Other parent", "Grandparent", "Other relative", "Other person"]
    },
    {
        id: "otherParentAlive",
        question: "Is [CHILD]'s other parent alive?",
        description: "This is the other parent who is not the main applicant.",
        options: [
            "Yes",
            "No"
        ]
    },
    {
        id: "otherParentInvolved",
        question: "Is [CHILD]'s other parent involved in [CHILD]'s life?",
        description: "For example, do they see [CHILD], support [CHILD], or make decisions about [CHILD]?",
        options: [
            "Yes",
            "No"
        ]
    },
    {
        id: "otherParentSeriousReason",
        question: "Is there a serious or compelling reason why [CHILD] should live in the UK without the other parent?",
        description: "Wanting a better education in the UK does not count as a serious or compelling reason. If the reason is education only, the Child Student visa is a separate route.",
        options: [
            "Yes",
            "No"
        ]
    },
    {
        id: "otherParentConsent",
        question: "Will [CHILD]'s other parent give written consent for [CHILD] to travel to and live in the UK with you?",
        description: "The consent letter must include the full names of [CHILD] and both parents, [CHILD]'s date of birth / passport number, agreement to travel to and live in the UK, dates / duration, signature, date and phone number, plus a copy of the other parent's ID.",
        options: [
            "Yes",
            "No",
            "Not sure"
        ]
    },
        {
        id: "childSponsorshipCover",
        question: "Does your official sponsorship cover [CHILD]?",
        description: "Check your sponsorship letter. It should say if it covers [CHILD] as well as you. Most sponsorships cover the student only. Only pick Yes if your letter explicitly says it covers [CHILD].",
        options: [
            "Yes",
            "No"
        ]
    },
    {
    id: "childFunding",
    title: "How will [CHILD]'s living costs be covered?",
    description: "Choose how you will cover [CHILD]'s living costs.",
    options: [
        "My own money covers [CHILD]",
        "My student loan covers [CHILD]"
    ]
},
    {
        id: "childTranslations",
        question: "Will any of [CHILD]'s documents be in a language other than English or Welsh?",
        description: "If yes, you will need a certified translation with the translator's name, signature, contact details, and confirmation that it is an accurate translation.",
        options: [
            "Yes",
            "No"
        ]
    },
];

/* ===========================
   INITIAL STATE
=========================== */

landingPage.style.display = "block";
questionPage.style.display = "none";
checklistPage.style.display = "none";

/* ===========================
   START BUTTON
=========================== */

startBtn.addEventListener("click", () => {

    landingPage.style.display = "none";

    questionPage.style.display = "block";

    currentQuestion = 0;

    renderQuestion();

});

/* ===========================
   TEMP BUTTONS
=========================== */

backBtn.addEventListener("click", () => {
    
                if (childrenActive) {
        // Back along the real path, not -1
                if (childrenHistory.length <= 1) {
            // First children question
            if (answers.family === "Yes, my partner and child(ren)") {
                // Family: back to last Partner question, not Intro
                childrenActive = false;
                childrenHistory = [];
                childrenQuestionIndex = 0;
                dependantActive = true;
                dependantQuestionIndex = dependantSpouseQuestions.length - 1;
                renderQuestion();
                return;
            }
            // Children-only: back to intro
            childrenActive = false;
            childrenHistory = [];
            childrenQuestionIndex = 0;
            questionPage.style.display = "none";
            showDependantIntro();
            return;
        }
        // Remove current question
        childrenHistory.pop();
        const prev = childrenHistory[childrenHistory.length - 1];
        // Remove prev too, renderQuestion will re-push it when we go forward again
        childrenHistory.pop();
        childrenQuestionIndex = prev.q;
        currentChildIndex = prev.child;
        renderQuestion();
        return;
    }
    
    if (dependantActive) {
    // Back along the real path, not -1
    if (dependantHistory.length <= 1) {
        // No previous Partner question -> back to intro
        dependantActive = false;
        dependantHistory = [];
        dependantQuestionIndex = 0;
        questionPage.style.display = "none";
        showDependantIntro();
        return;
    }
    // Remove current
    dependantHistory.pop();
    const prev = dependantHistory[dependantHistory.length - 1];
    // Remove prev too, renderQuestion will re-push it on forward
    dependantHistory.pop();
    dependantQuestionIndex = prev;
    renderQuestion();
    return;
}

    /* ===========================
       DED BACK NAVIGATION
    =========================== */

    if (dedActive) {

        if (dedQuestionIndex > 0) {

            /*
               If DED 1 was answered "No" or "Not sure",
               DED 2 was skipped.

               Therefore, going back from DED 3
               must return directly to DED 1.
            */

            if (
                dedQuestionIndex === 2 &&
                (
                    answers.dedGovernmentSponsored === "No" ||
                    answers.dedGovernmentSponsored === "Not sure"
                )
            ) {

                dedQuestionIndex = 0;

                renderQuestion();

                return;

            }

            dedQuestionIndex--;

            renderQuestion();

            return;

        }


        /*
           At DED 1 — leave DED and return
           to the dependant-intent question.
        */

        dedActive = false;

        dedQuestionIndex = 0;

        dedRoute = null;

        renderQuestion();

        return;

    }


    /* ===========================
       DEPENDANT BACK NAVIGATION
    =========================== */

    if (dependantActive) {

        /*
           If we are on dependant Question 1,
           go back to the dependant intro page.
        */

        if (dependantQuestionIndex === 0) {

            dependantActive = false;

            dependantQuestionIndex = 0;

            questionPage.style.display = "none";

            dependantIntroPage.style.display = "flex";

            return;

        }


        /*
           Normal dependant question navigation.
        */

        if (dependantQuestionIndex > 0) {

            /*
               Relationship branching:

               Q2 = Married certificate
               Q3 = Civil partnership certificate
               Q4 = Unmarried 2-year relationship

               Going back from any of these should
               return to Q1.
            */

            if (
                dependantQuestionIndex === 1 ||
                dependantQuestionIndex === 2 ||
                dependantQuestionIndex === 3
            ) {

                dependantQuestionIndex = 0;

                renderQuestion();

                return;

            }


            /*
               Going back from the relationship
               evidence question returns to the
               unmarried-partner question.
            */

            if (
                dependantQuestionIndex === 4
            ) {

                dependantQuestionIndex = 3;

                renderQuestion();

                return;

            }


            /*
               Going back from the government
               sponsorship question returns to the
               relationship branch that led here.
            */

            if (
                dependantQuestionIndex === 5
            ) {

                if (
                    answers.dependantRelationship ===
                    "Married"
                ) {

                    dependantQuestionIndex = 1;

                } else if (
                    answers.dependantRelationship ===
                    "Civil partner"
                ) {

                    dependantQuestionIndex = 2;

                } else if (
                    answers.dependantRelationship ===
                    "Unmarried partner"
                ) {

                    dependantQuestionIndex = 4;

                }

                renderQuestion();

                return;

            }


            /*
               Going back from normal maintenance
               returns to the government sponsorship
               question if that route was active.
            */

            if (
                dependantQuestionIndex === 6
            ) {

                if (
                    answers.dedGovernmentSponsored ===
                    "Yes"
                ) {

                    dependantQuestionIndex = 5;

                } else {

                    if (
                        answers.dependantRelationship ===
                        "Married"
                    ) {

                        dependantQuestionIndex = 1;

                    } else if (
                        answers.dependantRelationship ===
                        "Civil partner"
                    ) {

                        dependantQuestionIndex = 2;

                    } else if (
                        answers.dependantRelationship ===
                        "Unmarried partner"
                    ) {

                        dependantQuestionIndex = 4;

                    }

                }

                renderQuestion();

                return;

            }


            /*
               Going back from the final translation
               question returns to the appropriate
               maintenance question.
            */

            if (
                dependantQuestionIndex === 7
            ) {

                if (
                    answers.dedGovernmentSponsored ===
                    "Yes" &&
                    answers.dependantGovernmentMaintenance ===
                    "Yes"
                ) {

                    dependantQuestionIndex = 5;

                } else {

                    dependantQuestionIndex = 6;

                }

                renderQuestion();

                return;

            }


            dependantQuestionIndex--;

            renderQuestion();

            return;

        }

    }


    /* ===========================
       INSERTED QUESTION NAVIGATION
    =========================== */

    if (insertedQuestion) {

        insertedQuestion = null;

        renderQuestion();

        return;

    }


    /* ===========================
       EXISTING BRANCH HISTORY
    =========================== */

    if (branchHistory.length > 0) {

        const lastBranch =
            branchHistory[branchHistory.length - 1];

        if (
            (questions[currentQuestion].id === "funding" &&
             lastBranch.id === "ecctis") ||

            (questions[currentQuestion].id === "previousSponsor" &&
             lastBranch.id === "fundingCombination")
        ) {

            insertedQuestion = branchHistory.pop();

            currentQuestion--;

            renderQuestion();

            return;

        }

    }


    /* ===========================
       NORMAL QUESTION NAVIGATION
    =========================== */

    if (currentQuestion === 0) {

        landingPage.style.display = "block";

        questionPage.style.display = "none";

        return;

    }

    currentQuestion--;

    renderQuestion();

});

dependantIntroOkBtn.addEventListener("click", () => {

    dependantIntroPage.style.display = "none";

    questionPage.style.display = "flex";

    if (answers.family === "Yes, my child(ren)") {
        // Child-only route - skip partner helper, go straight to children
        childrenActive = true;
        childrenQuestionIndex = 0;
        currentChildIndex = 1;
        renderQuestion();
    } else {
        // Partner-only OR Family (partner first, children after)
        startDependantQuestionnaire();
    }

});

dependantIntroBackBtn.addEventListener("click", () => {

    dependantIntroPage.style.display = "none";

    dependantActive = false;

    dependantQuestionIndex = 0;

    currentQuestion = questions.length - 1;

    insertedQuestion = null;

    questionPage.style.display = "flex";

    renderQuestion();

});

    /* ===========================
       DEPENDANT INTRO - DYNAMIC WORDING
       =========================== */

    function showDependantIntro() {
        const title = document.getElementById("dependantIntroTitle");
        const subtitle = document.getElementById("dependantIntroSubtitle");
        const okBtn = document.getElementById("dependantIntroOkBtn");

        if (answers.family === "Yes, my partner") {
            if (subtitle) subtitle.innerHTML = `Next, you'll complete the <strong>Dependant Partner Questionnaire</strong> for your partner.`;
            if (okBtn) okBtn.textContent = "OK — Continue to Partner Questionnaire";
        } else if (answers.family === "Yes, my child(ren)") {
            if (subtitle) subtitle.innerHTML = `Next, you'll complete the <strong>Dependant Child(ren) Questionnaire</strong> for your child(ren).`;
            if (okBtn) okBtn.textContent = "OK — Continue to Children Questionnaire";
        } else if (answers.family === "Yes, my partner and child(ren)") {
            if (subtitle) subtitle.innerHTML = `Next, you'll complete the <strong>Family Dependant Questionnaire</strong> — first for your partner, then for your child(ren).`;
            if (okBtn) okBtn.textContent = "OK — Continue to Family Questionnaire";
        }

        dependantIntroPage.style.display = "flex";
    }

nextBtn.addEventListener("click", () => {

        const currentQuestionData = dedActive
    ? dependantEligibilityQuestions[dedQuestionIndex]
    : childrenActive
        ? dependantChildrenQuestions[childrenQuestionIndex]
        : dependantActive
        ? dependantSpouseQuestions[dependantQuestionIndex]
        : (insertedQuestion || questions[currentQuestion]);

    const selected = document.querySelector(
    `input[name="${currentQuestionData.id}"]:checked`
);

const selectedValue =
    selected
        ? selected.value
        : answers[currentQuestionData.id];

if (!selectedValue) {

    alert("Please select an option before continuing.");

    return;

}

    /* ===========================
       CHILDREN QUESTION FLOW - STEP 3
       =========================== */

    if (childrenActive) {

        if (currentQuestionData.id === "childrenCount") {

            if (selectedValue === "5 or more") {
                childrenQuestionIndex = 1;
                renderQuestion();
                return;
            }

            totalChildrenCount = parseInt(selectedValue, 10);
            currentChildIndex = 1;
            childrenQuestionIndex = 2;
            renderQuestion();
            return;
        }

        if (currentQuestionData.id === "childrenCountExact") {
            totalChildrenCount = parseInt(selectedValue, 10);
            currentChildIndex = 1;
            childrenQuestionIndex = 2;
            renderQuestion();
            return;
        }

        if (currentQuestionData.id === "childAge") {

            if (selectedValue === "18") {
                alert("Based on the information provided, this child does not currently meet the age requirement for a new dependant child application. A new child dependant must normally be under 18 on the date of application, unless they were last granted permission as your dependant child.");
                return;
            }

            if (selectedValue === "16-17") {
                childrenQuestionIndex = 3;
                renderQuestion();
                return;
            }

                // Under 11 / 11-15 -> skip Q2a, go to Other Parent Gate
    childrenQuestionIndex = 6; // otherParentAlive
    renderQuestion();
    return;
        }

        if (currentQuestionData.id === "childIndependentPartner") {
            if (selectedValue === "Yes") {
                alert("Based on the information provided, this child may not meet the independent life requirement. A dependant child aged 16-17 must normally not be living an independent life, which includes not being in a partner relationship / married / in a civil partnership. Please verify this before continuing.");
                return;
            }
            childrenQuestionIndex = 4;
            renderQuestion();
            return;
        }

        if (currentQuestionData.id === "childIndependentLiving") {
            if (selectedValue === "Lives elsewhere for another reason") {
                alert("Based on the information provided, this child may not meet the independent life requirement. A dependant child must normally live with a parent, unless they are away for full-time education. If this child lives with the other parent or a relative who cares for them, please go back and select 'Lives with someone else'. Please verify this before continuing.");
                return;
            }
            if (selectedValue === "Lives with someone else") {
                childrenQuestionIndex = 5;
                renderQuestion();
                return;
            }
                // Living pass -> go to Other Parent Gate
    childrenQuestionIndex = 6; // otherParentAlive
    renderQuestion();
    return;
        }

        if (currentQuestionData.id === "childIndependentLivesWith") {
            if (selectedValue === "Other person") {
    alert("Based on the information provided, this child may not meet the independent life requirement. A dependant child must normally live with a parent, unless they are away for full-time education, or living with a relative who cares for them while applying to join a parent. If this person is not a parent or relative, you will need to explain who they are, why the child lives with them, and provide evidence if they are the child's legal guardian. If none of these apply, please seek immigration advice before applying.");
            }
                  if (selectedValue === "Other parent") {
    answers["otherParentAlive_" + currentChildIndex] = "Yes";
    childrenQuestionIndex = 7;
  } else {
    childrenQuestionIndex = 6;
                  }
    renderQuestion();
    return;
        }
            if (currentQuestionData.id === "otherParentAlive") {
        if (selectedValue === "No") {
                        // Sole surviving parent -> no consent needed
            // If sponsored, ask Sponsorship Cover, else go to Translations (last)
            if (isGovernmentSponsoredDependantRoute()) {
                childrenQuestionIndex = 10; // childSponsorshipCover
            } else {
                childrenQuestionIndex = 11; // childTranslations
            }
            renderQuestion();
            return;
        }
        // Yes -> ask Involved
        childrenQuestionIndex = 7; // otherParentInvolved
        renderQuestion();
        return;
    }

    if (currentQuestionData.id === "otherParentInvolved") {
        if (selectedValue === "No") {
                        // Possible sole parental responsibility -> no consent needed
            if (isGovernmentSponsoredDependantRoute()) {
                childrenQuestionIndex = 10; // childSponsorshipCover
            } else {
                childrenQuestionIndex = 11; // childTranslations
            }
            renderQuestion();
            return;
        }
        // Yes -> ask Serious Reason
        childrenQuestionIndex = 8; // otherParentSeriousReason
        renderQuestion();
        return;
    }

    if (currentQuestionData.id === "otherParentSeriousReason") {
        if (selectedValue === "No") {
            alert("If there is no serious or compelling reason, this child may not be eligible as a dependant on this route. Please check the rules or consider the Child Student visa if the reason is education only.");
            return;
        }
        // Yes -> ask Consent
        childrenQuestionIndex = 9; // otherParentConsent
        renderQuestion();
        return;
    }

    if (currentQuestionData.id === "otherParentConsent") {
        if (selectedValue === "Yes") {
                        // Consent given -> go to money / translations
            if (isGovernmentSponsoredDependantRoute()) {
                childrenQuestionIndex = 10; // childSponsorshipCover
            } else {
                childrenQuestionIndex = 11; // childTranslations
            }
            renderQuestion();
            return;
        }
        alert("Written consent from the other parent is required for this route. You cannot continue without it.");
        return;
    }
    
                if (currentQuestionData.id === "childSponsorshipCover") {
        // Yes = sponsor covers -> skip Funding, go to Translations
        // No = sponsor does not cover -> show Funding
        if (selectedValue === "Yes") {
            childrenQuestionIndex = 12; // childTranslations
        } else {
            childrenQuestionIndex = 11; // childFunding
        }
        renderQuestion();
        return;
    }

    if (currentQuestionData.id === "childFunding") {
        // Funding -> Translations
        childrenQuestionIndex = 12; // childTranslations
        renderQuestion();
        return;
    }

    if (currentQuestionData.id === "childTranslations") {
        // End of this child
        if (currentChildIndex < totalChildrenCount) {
            // More children left -> go to next child, back to Age
            currentChildIndex++;
            childrenQuestionIndex = 2; // childAge
            renderQuestion();
            return;
        }
        // No more children -> go to Payment for now
        childrenActive = false;
        childrenQuestionIndex = 0;
        questionPage.style.display = "none";
        showPaymentSummary();
        paymentPage.style.display = "flex";
        return;
    }

    }
    
    /* ===========================
   DEPENDANT QUESTION FLOW
   =========================== */

if (
    !dedActive &&
    !dependantActive &&
    currentQuestionData.id === "funding"
) {

    const fullySponsored =
        answers.dedGovernmentSponsored ===
        "Yes, fully sponsored by the government";

    const partlySponsored =
        answers.dedGovernmentSponsored ===
        "Yes, partly sponsored by the government";

    const governmentDependantRoute =
        (
            fullySponsored ||
            partlySponsored
        ) &&
        answers.dedGovernmentCourseLength === "Yes";

    const officialSponsorship =
        "I have official financial sponsorship (e.g. government, international company, university, or recognised organisation)";

    const combinationFunding =
        "Combination of funding sources";


    if (
        governmentDependantRoute &&
        fullySponsored &&
        selectedValue !== officialSponsorship
    ) {

        alert(
`YOUR FUNDING ANSWER DOES NOT MATCH YOUR PREVIOUS ANSWER

You previously indicated that your studies are fully sponsored by the government.

If that is correct, select:

"I have official financial sponsorship..."

If your government sponsorship does not actually cover all of your study funding, go back and review your previous answer.`
        );

        return;
    }


    if (
        governmentDependantRoute &&
        partlySponsored &&
        selectedValue !== combinationFunding
    ) {

        alert(
`YOUR FUNDING ANSWER DOES NOT MATCH YOUR PREVIOUS ANSWER

You previously indicated that your studies are partly sponsored by the government.

If that is correct, select:

"Combination of funding sources"

This is because your government sponsorship forms part of your funding while another source provides the remaining funding.

If this is not correct, go back and review your previous answer.`
        );

        return;
    }

}

if (dependantActive) {

    if (currentQuestionData.id === "dependantRelationship") {

        if (selected.value === "Married") {

            dependantQuestionIndex = 1;

        } else if (selected.value === "Civil partner") {

            dependantQuestionIndex = 2;

        } else if (selected.value === "Unmarried partner") {

            dependantQuestionIndex = 3;

        }

        renderQuestion();

        return;

    }


    if (currentQuestionData.id === "marriageCertificate") {

    if (selected.value === "No") {

        alert(
`MARRIAGE CERTIFICATE REQUIRED

A marriage certificate is the primary evidence used to prove a marriage for a dependant partner application.

If you are legally married but do not currently have your marriage certificate, you should obtain an official copy or other acceptable official evidence of the marriage before submitting the application.

If your marriage took place outside the UK, the evidence should be an appropriate equivalent that is valid under the law of the country where the marriage took place.

Important: Do not rely on informal evidence such as photographs, messages or wedding invitations as a substitute for official marriage evidence where an official marriage certificate or equivalent is available.

If your document is not in English or Welsh, you may need a certified translation.`
        );

    }

    if (selected.value === "Not sure") {

        alert(
`CHECK YOUR MARRIAGE EVIDENCE

For a married dependant partner application, you should normally have official evidence of the marriage, such as a marriage certificate or an acceptable equivalent.

Check whether you have the official marriage certificate/equivalent issued by the relevant authority and whether it identifies both spouses and the relevant marriage details.

If your marriage took place outside the UK, make sure the document is valid under the law of the country where the marriage took place.

If you are still unsure whether your document is acceptable, verify it before submitting the application.

If your document is not in English or Welsh, you may need a certified translation.`
        );

    }

    dependantQuestionIndex =
        isGovernmentSponsoredDependantRoute()
            ? 5
            : 6;

    renderQuestion();
    return;
}

if (currentQuestionData.id === "civilPartnershipCertificate") {

    if (selected.value === "No") {

        alert(
`CIVIL PARTNERSHIP CERTIFICATE

You have indicated that you do not have your civil partnership certificate.

This document is commonly used to prove your legal relationship with the main Student visa applicant.

If your civil partnership has been legally registered, contact the relevant registration authority to obtain an official certificate or replacement copy.

If your civil partnership was registered outside the UK, check which official document proves the registration. Documents that are not in English or Welsh may also need a certified translation.

IMPORTANT:
Do not assume that you are ineligible solely because you do not currently have the certificate. Make sure you can provide acceptable evidence of your civil partnership.`
        );

    }

    if (selected.value === "Not sure") {

        alert(
`VERIFY YOUR CIVIL PARTNERSHIP STATUS

Before continuing, confirm whether your relationship has been legally registered as a civil partnership.

A civil partnership is a legally recognised relationship, not simply a relationship in which two people live together or intend to commit to each other.

If your civil partnership has been registered, contact the relevant registration authority to confirm how to obtain official evidence of it.

If you are unsure whether your relationship qualifies as a civil partnership, verify your status before proceeding with this option.`
        );

        return;
    }

    dependantQuestionIndex =
        isGovernmentSponsoredDependantRoute()
            ? 5
            : 6;

    renderQuestion();
    return;
}

 if (currentQuestionData.id === "unmarriedPartnerTwoYears") {

        if (selected.value === "Yes") {

            dependantQuestionIndex = 4;

            renderQuestion();

            return;

        }

        if (selected.value === "No") {

            alert(
                "Based on the information provided, you do not currently meet the relationship requirements for an unmarried partner dependant application."
            );

            return;

        }

        if (selected.value === "Not sure") {

            alert(
                "Please verify whether your relationship meets the 2-year requirement before continuing."
            );

            return;

        }

    }


    if (currentQuestionData.id === "unmarriedRelationshipEvidence") {

    if (selected.value === "Other supporting evidence") {

        alert(
`OTHER SUPPORTING EVIDENCE

You can provide other documents that help demonstrate that your relationship is genuine and ongoing.

Examples include:

• Money transfer receipts or financial support records.
• Birth certificates of children you share.
• Flight tickets or travel bookings showing visits to each other.
• Photographs together taken over time.
• Call logs, messages or other communication records.
• Letters or statements from people who know about your relationship.

IMPORTANT:
These are examples, not a compulsory list. Provide relevant evidence that reflects your circumstances.`
        );

    }

    dependantQuestionIndex =
        isGovernmentSponsoredDependantRoute()
            ? 5
            : 6;

    renderQuestion();

    return;

}


    if (currentQuestionData.id === "dependantGovernmentMaintenance") {

        if (selected.value === "Yes") {

            // Government sponsorship covers the dependant.
            // Skip the normal maintenance question.

            dependantQuestionIndex = 7;

            renderQuestion();

            return;

        }

        if (selected.value === "No") {

            // Normal maintenance requirement applies.

            dependantQuestionIndex = 6;

            renderQuestion();

            return;

        }

        if (selected.value === "I'm not sure") {
    alert(
        "Please verify whether your financial sponsorship letter confirms that your dependant's living costs are covered before continuing."
    );
    return;
}

    }


    if (currentQuestionData.id === "dependantMaintenance") {

    if (selected.value === "I'm not sure") {

        alert(
`CHECK YOUR DEPENDANT'S MAINTENANCE FUNDS

Your dependant normally needs to meet a separate financial requirement in addition to the funds required for the main Student.

The required amount is:

£845 per month if the Student will study in London, or
£680 per month if the Student will study outside London.

This is normally required for up to 9 months, or for the shorter period of permission being applied for.

The required funds can be held by either the dependant or the main Student, provided the financial requirements are met.

The funds must be in addition to the funds required for the main Student and any other dependant. They normally also need to have been held for 28 consecutive days before the application, subject to the applicable financial-evidence rules.

If you're unsure whether the funds available to you meet the requirement, verify this before submitting the application.`
        );

    }

    dependantQuestionIndex = 7;

    renderQuestion();

    return;
}


    if (currentQuestionData.id === "dependantNonEnglishDocuments") {

    if (selectedValue === "Not sure") {

        alert(
`CHECK YOUR DOCUMENTS

Any document you provide to support your dependant's application that is not in English or Welsh must normally be accompanied by a certified translation.

The translation must meet the Home Office requirements, including confirmation that it is an accurate translation, the date of translation, the translator's or translation company's details, and the required signature/contact details.

If you are unsure whether any of your documents require translation, check the language of each document before submitting your application.`
        );

        return;
    }

        // Family: Partner done -> start Children, not Payment
    if (answers.family === "Yes, my partner and child(ren)") {
        dependantActive = false;
        dependantQuestionIndex = 0;
        childrenActive = true;
        childrenHistory = [];
        childrenQuestionIndex = 0; // How many children
        currentChildIndex = 1;
        dependantIntroPage.style.display = "none";
        questionPage.style.display = "flex";
        renderQuestion();
        return;
    }

    // Partner only: Partner done -> Payment
    dependantActive = false;
    dependantQuestionIndex = 0;
    dependantIntroPage.style.display = "none";
    questionPage.style.display = "none";
    showPaymentSummary();
    paymentPage.style.display = "flex";
    return;
}

}


/* ===========================
       DED QUESTION FLOW
       =========================== */

    if (dedActive) {


        /* ===========================
           DED 1 — GOVERNMENT SPONSOR
        =========================== */

        if (currentQuestionData.id === "dedGovernmentSponsored") {

    if (
        selected.value ===
        "Yes, fully sponsored by the government"
    ) {

        dependantEligible = null;

        dedQuestionIndex = 1;

        renderQuestion();

        return;
    }

    if (
        selected.value ===
        "Yes, partly sponsored by the government"
    ) {

        dependantEligible = null;

        dedQuestionIndex = 1;

        renderQuestion();

        return;
    }

        if (selected.value === "No") {

        // FE -> cannot be postgraduate, so skip Postgraduate question
        // Go straight to Ineligible
        if (answers.mainCourseType === "Foundation / A-levels / College course only") {
            dedRoute = "ineligible";
            dependantEligible = false;
            showDEDIneligibleResult();
            return;
        }

        // Degree -> go to Postgraduate Level
        dedQuestionIndex = 2;

        renderQuestion();

        return;
    }

    if (selected.value === "Not sure") {

        alert(
`CHECK YOUR GOVERNMENT SPONSORSHIP

To qualify for dependants through the government-sponsored Student route, your scholarship or sponsorship must be funded by a national government.

If you are unsure whether your scholarship or sponsorship qualifies, verify this with your official sponsor before continuing.`
        );

        return;
    }
}


        /* ===========================
   DED 2 — GOVERNMENT COURSE LENGTH
=========================== */

if (
    currentQuestionData.id ===
    "dedGovernmentCourseLength"
) {

    if (
    answers.dedGovernmentCourseLength ===
    "Yes"
) {

    dedRoute = "eligible";

    showDEDEligibleResult();

    return;

}

    if (
        answers.dedGovernmentCourseLength ===
        "Not sure"
    ) {

        showDEDGovernmentCourseLengthVerification();

        dedRoute = "postgraduate";

        dedQuestionIndex = 2;

        renderQuestion();

        return;

    }

        // "No" → course is less than 6 months.
    // Postgraduate route needs 9 months+, so it cannot be satisfied either.
    // Stop here, do not send to postgraduate route.

    dedRoute = "ineligible";

    dependantEligible = false;

    showDEDIneligibleResult();

    return;

}

        /* ===========================
   DED 3 — POSTGRADUATE LEVEL
=========================== */

if (
    currentQuestionData.id ===
    "dedPostgraduateLevel"
) {

    if (
        answers.dedPostgraduateLevel ===
        "Yes"
    ) {

        dedRoute = "postgraduate";

        dedQuestionIndex = 3;

        renderQuestion();

        return;

    }

    if (
        answers.dedPostgraduateLevel ===
        "Not sure"
    ) {

        showDEDPostgraduateLevelVerification();

        return;

    }

    // "No" → postgraduate route is not satisfied.

dedRoute = "ineligible";

showDEDIneligibleResult();

return;

}

/* ===========================
   DED 4 — POSTGRADUATE LENGTH
=========================== */

if (
    currentQuestionData.id ===
    "dedPostgraduateLength"
) {

    if (
        answers.dedPostgraduateLength ===
        "Yes"
    ) {

        dedRoute = "postgraduate";

        dedQuestionIndex = 4;

        renderQuestion();

        return;

    }

    if (
        answers.dedPostgraduateLength ===
        "Not sure"
    ) {

        showDEDPostgraduateLengthVerification();

        return;

    }

    // "No" → postgraduate route is not satisfied.

dedRoute = "ineligible";

showDEDIneligibleResult();

return;

}


        /* ===========================
   DED 5 — POSTGRADUATE COURSE TYPE
=========================== */

if (
    currentQuestionData.id ===
    "dedPostgraduateType"
) {

    if (
    answers.dedPostgraduateType ===
    "PhD or other doctoral qualification" ||
    answers.dedPostgraduateType ===
    "Research-based higher degree"
) {

    dedRoute = "eligible";

dependantEligible = true;

showDEDEligibleResult();

return;

}

    if (
        answers.dedPostgraduateType ===
        "I'm not sure"
    ) {

        showDEDPostgraduateTypeVerification();

        return;

    }

    // "Other / taught course" →
// postgraduate route is not satisfied.

dedRoute = "ineligible";

dependantEligible = false;

showDEDIneligibleResult();

return;

}


        /*
         * VERY IMPORTANT:
         * If DED is active, NEVER allow the
         * normal Student questionnaire to run.
         */

        return;

    }


    /* ===========================
       NORMAL QUESTION VERIFICATIONS
       =========================== */

    if (
        currentQuestionData.id === "ecctis" &&
        answers.ecctis === "No"
    ) {

        showEcctisVerification();

        return;

    }


    if (
        currentQuestionData.id === "english" &&
        answers.english === "Not sure"
    ) {

        showEnglishVerification();

        return;

    }


    if (
        currentQuestionData.id === "cas" &&
        answers.cas ===
        "No, I have not received my CAS"
    ) {

        showCASVerification();

        return;

    }


    if (
        currentQuestionData.id === "atas" &&
        answers.atas === "I'm not sure"
    ) {

        showATASVerification();

        return;

    }


    /* ===========================
       DEPENDANT INTENT → START DED
       =========================== */

    if (
        currentQuestionData.id === "family" &&
        (
            answers.family === "Yes, my partner" ||
            answers.family === "Yes, my child(ren)" ||
            answers.family ===
            "Yes, my partner and child(ren)"
        )
    ) {

        startDependantEligibilityDetermination();

        return;

    }


    /* ===========================
       ENGLISH → ECCTIS BRANCH
       =========================== */

    if (
        currentQuestionData.id === "english" &&
        answers.english ===
        "Degree taught in English" &&
        insertedQuestion === null
    ) {

        insertedQuestion = ecctisQuestion;

        renderQuestion();

        return;

    }


    /* ===========================
       NORMAL QUESTION PROGRESSION
       =========================== */

    if (
        currentQuestion <
        questions.length - 1
    ) {


        /* ===========================
           FUNDING → COMBINATION BRANCH
        =========================== */
if (
    !dedActive &&
    !dependantActive &&
    currentQuestionData.id === "funding" &&
    dependantEligible
) {

    const officialSponsorship =
        "I have official financial sponsorship (e.g. government, international company, university, or recognised organisation)";

    const governmentDependantRoute =
        answers.dedGovernmentSponsored === "Yes" &&
        answers.dedGovernmentCourseLength === "Yes";

    if (
        governmentDependantRoute &&
        selectedValue !== officialSponsorship
    ) {

        alert(
`DEPENDANT ELIGIBILITY NEEDS TO BE REVIEWED

Earlier, you indicated that you qualify to bring dependant(s) through the government-sponsored Student route.

However, the funding option you have selected does not indicate that your studies are being funded through the government sponsorship on which that eligibility was based.

If you are not receiving qualifying government sponsorship, you may not meet the requirements to bring dependant(s) under this route.

Please review your funding information before continuing.`
        );

        return;
    }
}

        if (
            questions[currentQuestion].id ===
            "funding" &&
            answers.funding ===
            "Combination of funding sources" &&
            insertedQuestion === null
        ) {

            insertedQuestion =
                fundingCombinationQuestion;

            renderQuestion();

            return;

        }


        /* ===========================
           INSERTED QUESTION HANDLING
        =========================== */

        if (insertedQuestion) {

            branchHistory.push(
                insertedQuestion
            );

            insertedQuestion = null;

            currentQuestion++;

            renderQuestion();

            return;

        }


        currentQuestion++;

        renderQuestion();

    } else {

    questionPage.style.display = "none";

    if (dependantEligible) {

        showDependantIntro();

    } else {

        showPaymentSummary();

        paymentPage.style.display = "flex";

    }

}

});

restartBtn.addEventListener("click", () => {

    location.reload();

}); 

function generateChecklist() {
    
    paymentPage.style.display = "none";

    checklistPage.style.display = "block";

    generatedChecklist.innerHTML = "";

    let checklistHTML = "";

    switch (answers.visaRoute) {

            case "Student Visa":
    case "Student Visa (Higher Education)":

            checklistHTML += buildStudentChecklist();

            checklistHTML += `
                <div class="guidanceNote">

                    <h3>Maintenance Funds – Check Your Study Location</h3>

                    <p>
                        Your Student visa application requires separate funds for your living costs in addition to the first-year course fees still to pay, as shown on your CAS.
                    </p>

                    <p>
                        The required maintenance amount depends on the
                        location of your <strong>main study site</strong>:
                    </p>

                    <p>
                        • London: £1,570 per month, for up to 9 months<br>
                        • Outside London: £1,203 per month, for up to 9 months
                    </p>

                    <p>
                        Check your CAS/course information to confirm your
                        main study location.
                    </p>

                    <p>
                        <strong>Important:</strong> The maintenance requirement
                        is for living costs and is separate from your tuition fees.
                    </p>

                </div>
            `;

            break;

        case "Skilled Worker Visa":

            checklistHTML += buildSkilledWorkerChecklist();

            break;

        case "Health and Care Worker Visa":

            checklistHTML += buildHealthCareChecklist();

            break;

    }

            if (String(answers.family || "").includes("partner")) {
        checklistHTML += buildSpouseChecklist();
    }

    if (String(answers.family || "").includes("child")) {
        checklistHTML += buildChildrenChecklist();
    }

    generatedChecklist.innerHTML = checklistHTML;

}

function buildStudentChecklist() {

    let html = `
        <h2>📋 Main Applicant – Student Visa</h2>

        <ul>
            <li>☐ Valid Passport</li>
            <li>☐ Confirmation of Acceptance for Studies (CAS)</li>
        </ul>
        <p class="checklist-note">
📌 Your CAS is issued by your education provider after you have accepted an unconditional offer. It contains important information UKVI uses to assess your Student Visa application.
</p>
    `;
        if (String(answers.mainAge || "").includes("16")) {
        html += `
            <ul>
                <li>☐ Parental Consent Letter</li>
            </ul>

            <p class="checklist-note">
                📌 You are 16 or 17. You must provide written consent from your parent(s) or legal guardian for your Student Visa application, your travel to the UK, and your living arrangements in the UK.
            </p>

            <ul>
                <li>☐ Proof of Care Arrangements in the UK</li>
            </ul>

            <p class="checklist-note">
                📌 You are 16 or 17. You must provide evidence of where you will live in the UK and who will care for you, for example your UK guardian, host family, school boarding arrangements, or approved accommodation.
            </p>
        `;

        // Birth Certificate - only if Parent funding hasn't already added it
        if (!String(answers.funding || "").includes("Parent") && !String(answers.fundingCombination || "").includes("Parent")) {
            html += `
                <ul>
                    <li>☐ Birth Certificate</li>
                </ul>

                <p class="checklist-note">
                    📌 This proves your relationship to the parent(s) or legal guardian who signed your Parental Consent Letter.
                </p>
            `;
        }
    }
    
    console.log("FUNDING VALUE:", JSON.stringify(answers.funding));
console.log("HAS SELF:", String(answers.funding || "").includes("Self"));
console.log("HAS PARENT:", String(answers.funding || "").includes("Parent(s)/Legal Guardian"));
console.log("HAS LOAN:", String(answers.funding || "").includes("Student Loan"));
console.log("HAS SPONSOR:", String(answers.funding || "").includes("Official Financial Sponsor"));

console.log(
    "FUNDING COMBINATION VALUE:",
    JSON.stringify(answers.fundingCombination)
);
    
// ===========================
// FUNDING DOCUMENTS
// ===========================

const funding = String(
    answers.funding === "Combination of funding sources"
        ? answers.fundingCombination
        : answers.funding
);


// SELF / PERSONAL FUNDING
if (
    funding === "I am funding myself" ||
    funding.includes("Self +")
) {
    html += `
        <ul>
            <li>☐ Personal Bank Statements</li>
        </ul>

        <p class="checklist-note">
            📌 Your bank statements must show that you have enough money to cover your tuition fees and living costs for the required period under UKVI financial requirements.
        </p>
    `;
}


// PARENT(S) / LEGAL GUARDIAN FUNDING
if (
    funding === "My Parent(s) or legal Guardian is funding me" ||
    funding.includes("Parent(s)/Legal Guardian")
) {
    html += `
        <ul>
            <li>☐ Parent(s)/Legal Guardian Bank Statements</li>
        </ul>
        
        <p class="checklist-note">
            📌 These statements must show that your parent(s) or legal guardian has enough money to support your tuition fees and living costs under UKVI financial requirements.
        </p>
        
        <ul>
            <li>☐ Parent(s)/Legal Guardian Sponsorship Letter</li>
        </ul>
        
         <p class="checklist-note">
            📌 This letter confirms that your parent(s) or legal guardian agrees to financially support your studies in the UK.
        </p>
        
        <ul>
            <li>☐ Birth Certificate</li>
        </ul>

        <p class="checklist-note">
            📌 This document proves your relationship to the parent(s) or legal guardian who is providing your financial support.
        </p>
    `;
}

// STUDENT LOAN
if (
    funding === "I am using a student loan" ||
    funding.includes("Student Loan")
) {
    html += `
        <ul>
            <li>☐ Student Loan Letter</li>
        </ul>

        <p class="checklist-note">
            📌 Your student loan must be from a government, government-sponsored, or regulated student loan provider. The loan letter should confirm the amount approved and that the funds will be available to you before you travel to the UK.
        </p>
    `;
}


// OFFICIAL FINANCIAL SPONSOR
if (
    funding ===
    "I have official financial sponsorship (e.g. government, international company, university, or recognised organisation)" ||
    funding.includes("Official Financial Sponsor")
) {
    html += `
        <ul>
            <li>☐ Official Financial Sponsor Letter</li>
        </ul>

        <p class="checklist-note">
            📌 This letter confirms that an approved organisation is sponsoring some or all of your tuition fees and/or living costs. If your sponsorship is already confirmed on your CAS, UKVI may not require a separate sponsor letter.
        </p>
    `;
}
    // English Language Evidence

    if (answers.english === "My education provider assessed me") {

  html += `
    <ul>
      <li>☐ CAS English Language Assessment Confirmation</li>
    </ul>

    <p class="checklist-note">
      📌 Check that your CAS states your education provider assessed your English language ability and how they assessed it, for example WAEC/NECO, normal IELTS, another test, or previous study. You do not normally need to submit a separate English test certificate unless your provider or CAS asks you to. This applies to degree-level study with a higher education provider with a track record of compliance.
    </p>
  `;

}

else if (answers.english === "Approved SELT") {

    html += `
        <ul>
            <li>☐ Approved English Language Evidence (SELT)</li>
        </ul>

        <p class="checklist-note">
            📌 Your SELT must be taken with a UKVI-approved test provider and must still be valid on the date you submit your Student visa application. Normal IELTS is not a SELT; for IELTS, it must be IELTS for UKVI. Keep your SELT unique reference number ready to enter on your application form.
        </p>
    `;

}

    else if (answers.english === "Degree taught in English") {

    html += `
        <ul>
            <li>☐ Degree Certificate / Evidence of Degree Taught in English</li>
        </ul>

        <p class="checklist-note">
            📌 You can use a degree from an institution outside the UK or Ireland to meet the English language requirement if it was taught in English. You will need an Ecctis Visa and Nationality assessment to confirm that the qualification is equivalent to a UK bachelor's degree or higher and was taught in English.
        </p>

        <ul>
            <li>☐ Ecctis Unique Person Identifier (UPI) Code</li>
        </ul>

        <p class="checklist-note">
            📌 After a successful Ecctis assessment, you receive a Unique Person Identifier (UPI) code. Enter this code on your visa application form when asked. 
        </p>
    `;

}

    // Continue with standard documents

    html += `
    <ul>
        <li>☐ Tuberculosis (TB) Test Certificate</li>
    </ul>
        
            <p class="checklist-note">
        📌 Your TB certificate must be issued by a Home Office-approved clinic. 
        For applicants applying from Nigeria, the certificate is required for a visa to the UK for more than 6 months if you have lived in Nigeria or another listed country for 6 months or more and were living there within the last 6 months. 
        The certificate is normally valid for 6 months.
    </p>
`;

    // Conditional Documents

    if (answers.atas === "Yes") {

    html += `
        <ul>
            <li>☐ ATAS Certificate</li>
        </ul>

        <p class="checklist-note">
            📌 Your CAS states that an ATAS certificate is required for your course. You must obtain the ATAS certificate before applying for your Student visa and provide it with your application.
        </p>
    `;

}

    if (answers.previousSponsor === "Yes") {

    html += `
        <ul>
            <li>☐ Written consent for your application from your financial sponsor</li>
        </ul>

        <p class="checklist-note">
            📌 You need this if, within the last 12 months, you completed a UK course funded by a Government or international scholarship agency that covered both your tuition fees and living costs. The sponsor must give written consent to your new Student Visa application.
        </p>
    `;

}

    if (answers.nonEnglishDocuments === "Yes") {

        html += `
            <ul>
                <li>☐ Certified Translations</li>
            </ul>
            
            <p class="checklist-note">
    📌 Any document that is not in English or Welsh must be accompanied by a full translation that can be independently verified by UKVI. The translation should include confirmation of its accuracy, the date of translation, the translator's name, signature and contact details.
</p>
        `;

    }
    
    html += `
    <div style="
        margin-top: 28px;
        margin-bottom: 24px;
        padding: 16px 18px;
        background: #f5f7fa;
        border-left: 4px solid #4a6fa5;
        border-radius: 6px;
        color: #555;
        font-size: 14px;
        line-height: 1.5;
    ">
        <strong style="
            display: block;
            margin-bottom: 8px;
            color: #333;
            font-size: 15px;
        ">
            📌 Academic Certificates and Transcripts
        </strong>

        Academic certificates and transcripts listed on your CAS: keep copies available.
        For degree-level study, these documents are generally not required with the
        initial Student visa application if your higher education provider has assessed
        them and recorded the relevant information on your CAS. UKVI may request them
        if needed.
    </div>
`;
    
    if (answers.english === "Not sure") {

    html += `
        <div class="checklist-warning">
            <strong>⚠️ English Language Requirement — Verification Needed</strong>

            <p>
                📌 You selected "Not sure" about how you will prove your English language ability.
            </p>

            <p>
                Before submitting your Student visa application, confirm which method you will use to meet the English language requirement.
            </p>

            <p>
                Check your CAS first. If it states that your education provider assessed your English language ability, you do not normally need a separate English test certificate. If it does not, this may include an approved Secure English Language Test (SELT), for example IELTS for UKVI, or, where applicable, a degree taught in English from outside the UK or Ireland supported by an Ecctis assessment. Normal IELTS is not a SELT.
            </p>

            <p>
                <strong>Do not submit your visa application until you have confirmed that you meet the English language requirement and have the appropriate evidence.</strong>
            </p>
        </div>
    `;

}

if (answers.atas === "I'm not sure") {
    html += `
        <div style="
            margin-top: 28px;
            margin-bottom: 24px;
            padding: 16px 18px;
            background: #fff8e1;
            border-left: 4px solid #f0b400;
            border-radius: 6px;
            color: #555;
            font-size: 14px;
            line-height: 1.5;
        ">
            <strong style="
                display: block;
                margin-bottom: 8px;
                color: #333;
                font-size: 15px;
            ">
                ⚠️ ATAS Certificate — Verification Needed
            </strong>

            📌 You selected "I'm not sure" about whether your course
            requires an ATAS certificate.

            Your Confirmation of Acceptance for Studies (CAS) should state
            whether an ATAS certificate is required for your course.

            Before submitting your Student visa application, check your CAS
            carefully or contact your education provider to confirm whether
            ATAS clearance is required.

            If ATAS is required, you must obtain the certificate before
            submitting your visa application.
        </div>
    `;
}

    return html;
    
}

function buildSpouseChecklist() {
    let html = `
        <h2>📋 Dependant Partner – Partner of Student</h2>

        <ul>
            <li>☐ Valid Passport (Partner)</li>
        </ul>

                <ul>
            <li>☐ Proof of Relationship to Main Applicant</li>
        </ul>
    `;

    const rel = String(answers.dependantRelationship || "");

    if (rel.includes("Married")) {
        html += `
            <p class="checklist-note">
                📌 Marriage Certificate. This proves your marriage to the Student.
            </p>
        `;
    } else if (rel.includes("Civil")) {
        html += `
            <p class="checklist-note">
                📌 Civil Partnership Certificate. This proves your civil partnership to the Student.
            </p>
        `;
    } else if (rel.includes("Unmarried") || rel.includes("living together") || rel.includes("Partner")) {
        html += `
            <p class="checklist-note">
                📌 Evidence of living together for 2+ years with the Student, for example joint tenancy, joint bank statements, or utility bills in both names.
            </p>
        `;
    } else {
        html += `
            <p class="checklist-note">
                📌 Marriage Certificate, Civil Partnership Certificate, or evidence of living together for 2+ years if unmarried partner.
            </p>
        `;
    }

    // Sponsorship Cover - if sponsor covers partner
        if (String(answers.dependantGovernmentMaintenance || "").includes("Yes")) {
        html += `
            <ul>
                <li>☐ Official Financial Sponsor Letter (covers Partner)</li>
            </ul>

            <p class="checklist-note">
                📌 Your sponsor letter must explicitly say it covers your dependant partner. Most sponsorships cover the student only. Only use this if your letter explicitly says it covers your dependant.
            </p>
        `;
    }

    // Partner Funding Q7 - Own / Main / Loan / Combination
            const partnerFunding = String(answers.dependantMaintenance || "").toLowerCase();

        if (partnerFunding.includes("own")) {
        html += `
            <ul>
                <li>☐ Partner's Own Bank Statements</li>
            </ul>
            <p class="checklist-note">
                📌 Bank statements in the partner's name, showing the required maintenance funds held for 28 days. Dependant maintenance is £845 per month if the main Student studies in London, or £680 per month outside London, for up to 9 months. This is in addition to the main Student's own maintenance and any other dependants.
            </p>
        `;
    }

        if (partnerFunding.includes("main student")) {
        html += `
            <ul>
                <li>☐ Main Applicant's Bank Statements (for Partner)</li>
            </ul>
            <p class="checklist-note">
                📌 Bank statements in the main Student's name, showing funds held for the dependant partner for 28 days. Dependant maintenance is £845 per month if the main Student studies in London, or £680 per month outside London, for up to 9 months. This is in addition to the main Student's own maintenance and any other dependants.
            </p>
        `;
    }

        if (partnerFunding.includes("loan")) {
        html += `
            <ul>
                <li>☐ Student Loan Letter (covers Partner)</li>
            </ul>
            <p class="checklist-note">
                📌 Loan letter must show it covers your dependant partner and the amount available for the partner.
            </p>
        `;
    }

        if (partnerFunding.includes("combination")) {
        html += `
            <div class="checklist-note">
                📌 <strong>Combination:</strong> Provide evidence for each source you are using to make up the total required maintenance amount for your partner. Total across all sources must meet the required maintenance amount for the partner. You don't need all sources — only the ones you are actually using.
            </div>
            <ul>
                <li>☐ Partner's Own Bank Statements (if using partner's own funds)</li>
                <li>☐ Main Applicant's Bank Statements (if using main's funds)</li>
                <li>☐ Student Loan Letter (if using loan for partner)</li>
            </ul>
        `;
    }

    // Translations for Partner
        if (answers.dependantNonEnglishDocuments === "Yes" || answers.nonEnglishDocuments === "Yes") {
        html += `
            <ul>
                <li>☐ Certified Translations (Partner documents)</li>
            </ul>
            <p class="checklist-note">
                📌 Any partner document not in English or Welsh must have a certified translation with translator's name, signature, contact details, and confirmation of accuracy.
            </p>
        `;
    }

    return html;
}

function buildSkilledWorkerChecklist() {

    return `
        <h2>Main Applicant - Skilled Worker Visa</h2>

        <p>Skilled Worker checklist coming next...</p>
    `;

}

function buildHealthCareChecklist() {

    return `
        <h2>Main Applicant - Health and Care Worker Visa</h2>

        <p>Health and Care checklist coming next...</p>
    `;

}

function buildChildrenChecklist() {
    let html = "";

    // How many children? - "1", "2", "3", "1 child", etc.
        let count = parseInt(String(answers.childrenCount || answers.childrenCount_1 || totalChildrenCount || "1")) || 1;
    if (count < 1) count = 1;
    if (count > 5) count = 5;

    for (let i = 1; i <= count; i++) {
        const label = count === 1 ? "Dependant Child" : "Dependant Child " + i;
        const childName = count === 1 ? "this child" : "Child " + i;
                const thisChildAge = String(answers["childAge_" + i] || answers.childAge || "");
      const thisChildLives = String(answers["childIndependentLiving_" + i] || "");
const thisChildLivesWith = String(answers["childIndependentLivesWith_" + i] || "");
      let independentNote = "Child is 16 or 17. Provide proof that the child normally lives with you at your address, for example a school letter, medical letter, or bank letter showing the child's current address.";
if (thisChildLivesWith === "Other parent") {
  independentNote = "Child is 16 or 17. Provide proof that the child normally lives with the other parent, for example a school letter, medical letter, or bank letter showing the child's current address with the other parent.";
} else if (thisChildLivesWith === "Grandparent" || thisChildLivesWith === "Other relative") {
  independentNote = "Child is 16 or 17. Provide proof of the child's current address with the relative who cares for them, for example a school letter, medical letter, or bank letter. Also explain the relative's relationship to the child, why the child lives with them, and why the child is now applying to join you.";
} else if (thisChildLivesWith === "Other person") {
  independentNote = "Child is 16 or 17. Provide proof of the child's current address, and explain who this person is and why the child lives with them. If this person is the child's legal guardian, provide evidence of that. If they are not a parent, relative, or legal guardian, seek immigration advice before applying.";
} else if (thisChildLives.includes("education")) {
  independentNote = "Child is 16 or 17 and away for full-time education. Provide a letter from the school, college, or university confirming this, plus proof that the child normally lives with a parent outside term time.";
} else if (thisChildLives.includes("elsewhere")) {
  independentNote = "Child is 16 or 17. Provide proof of the child's current address, and explain where the child lives, who with, and why. A dependant child must normally live with a parent, unless away for full-time education, so seek immigration advice before applying if this does not apply.";
}
        const thisChildFunding = String(answers["childFunding_" + i] || answers.childFunding || "").toLowerCase();
        const thisOtherParentAlive = String(answers["otherParentAlive_" + i] || answers.otherParentAlive || "");
        const thisOtherParentInvolved = String(answers["otherParentInvolved_" + i] || answers.otherParentInvolved || "");
        const thisOtherSerious = String(answers["otherParentSeriousReason_" + i] || answers.otherParentSeriousReason || "");
        const thisOtherConsent = String(answers["otherParentConsent_" + i] || answers.otherParentConsent || "");
        const thisChildTranslations = answers["childTranslations_" + i] || answers.childTranslations;

        html += `
            <h2>📋 ${label} – Child of Student</h2>

            <ul>
                <li>☐ Valid Passport (Child)</li>
            </ul>

            <ul>
                <li>☐ Birth Certificate (Child)</li>
            </ul>

                        <p class="checklist-note">
                📌 The birth certificate must show the child's full name and date of birth, and name you as a parent. If the other parent is also named on it, include it as it is — that also helps prove their relationship to the child.
            </p>

            <ul>
                <li>☐ Tuberculosis (TB) Test Certificate (Child)</li>
            </ul>
        `;

        // TB age distinction - under 11 vs 11+
                // TB age distinction - under 11 vs 11+
        const ageLower = thisChildAge.toLowerCase();
        if (ageLower.includes("under 11") || ageLower.includes("0-10") || ageLower.includes("under 5") || ageLower.includes("5-10") || ageLower.includes("0-5")) {
            html += `
                <p class="checklist-note">
                    📌 Child is under 11. No chest X-ray is required. Child must still attend a Home Office-approved clinic for TB assessment, and you must provide the TB certificate issued after assessment.
                </p>
            `;
        } else {
            html += `
                <p class="checklist-note">
                    📌 Child is 11 or over. TB certificate from a Home Office-approved clinic including chest X-ray is required. Certificate is normally valid for 6 months.
                </p>
            `;
        }

                // Other Parent - 4 keys: Alive, Involved, SeriousReason, Consent
                        // Other Parent - 4 keys: Alive, Involved, SeriousReason, Consent
        const otherAlive = thisOtherParentAlive;
        const otherInvolved = thisOtherParentInvolved;
        const otherSerious = thisOtherSerious;
        const otherConsent = thisOtherConsent;

        if (otherAlive.includes("No")) {
            // Case 3 - Not alive
            html += `
                <ul>
                    <li>☐ Death Certificate of Other Parent</li>
                </ul>

                <p class="checklist-note">
                    📌 The other parent is not alive. Provide the death certificate. You do not need consent or sole responsibility evidence in this case.
                </p>
            `;
        } else if (otherInvolved.includes("No")) {
            // Case 2 - Alive + NOT involved
            html += `
                <ul>
                    <li>☐ Proof of Sole Responsibility</li>
                </ul>

                <p class="checklist-note">
                    📌 The other parent is alive but not involved in the child's life. Provide evidence of sole responsibility — that you alone make the important decisions, provide day-to-day care, and pay for the child, and that the other parent is not involved.
                </p>
            `;
        } else if (otherInvolved.includes("Yes")) {
            // Case 1 - Alive + Involved
            // Consent
            if (otherConsent.includes("Yes")) {
                html += `
                    <ul>
                        <li>☐ Other Parent Consent Letter</li>
                    </ul>

                    <p class="checklist-note">
                     📌 The consent letter must include the full names of ${childName} and both parents, ${childName}'s date of birth / passport number, agreement to travel to and live in the UK with you, dates / duration, signature, date and phone number, plus a copy of the other parent's ID.
                    </p>
                `;
            } else if (otherConsent.includes("No")) {
                html += `
                    <div class="checklist-warning">
                        <strong>⚠️ Other Parent Consent — No</strong>
                        <p>📌 You selected that the other parent will NOT give written consent. Without consent, you will normally need to show sole responsibility or a court order. Do not submit until you have resolved this.</p>
                    </div>
                `;
            } else if (otherConsent.includes("Not sure")) {
                html += `
                    <div class="checklist-warning">
                        <strong>⚠️ Other Parent Consent — Verification Needed</strong>
                        <p>📌 You selected "Not sure" about consent. Confirm with the other parent before submitting. You need their written consent, or sole responsibility evidence if they are not involved.</p>
                    </div>
                `;
            }

            // Serious & Compelling - only for Alive + Involved
            if (otherSerious.includes("Yes")) {
                html += `
                    <ul>
                        <li>☐ Serious and Compelling Reasons Statement</li>
                    </ul>

                    <p class="checklist-note">
                        📌 You have a serious and compelling reason why the child should live in the UK without the other parent. Explain it clearly and include suitable UK care plans (showing school / childcare arrangements while you study).
                    </p>

                    <div class="checklist-note">
                        <strong>What does NOT usually qualify:</strong><br>
                        Simply preferring to keep the family together, wanting better UK schooling, or the other parent being busy with their own job in your home country is generally not considered "serious and compelling" enough on its own.
                    </div>

                    <div class="checklist-note">
                        <strong>What DOES carry weight:</strong><br>
                        - Lack of safe / stable care back home: The other parent is unable to care for the child due to severe physical or mental illness, disability, incarceration, or living in an unsafe / unstable environment.<br>
                        - Child's specific needs: The child has medical, developmental, or emotional needs that can only be met by being with you, or separating them from you would cause demonstrable harm.<br>
                        - No alternative family support: There are no other reliable relatives in your home country who can step in to care for the child while you study.<br>
                        - Suitable UK care plans (showing school / childcare arrangements while you study).
                    </div>
                `;
            } else if (otherSerious.includes("No")) {
                html += `
                    <div class="checklist-warning">
                        <strong>⚠️ Serious and Compelling Reason — No</strong>
                        <p>📌 You selected No serious or compelling reason. Wanting a better education in the UK alone does not count. If the reason is education only, the Child Student visa is a separate route — the child may not qualify as your dependant on this basis.</p>
                    </div>
                `;
            }
        } else {
            // Fallback - Alive answered, Involved not answered yet
            html += `
                <ul>
                    <li>☐ Other Parent Consent Letter OR Proof of Sole Responsibility</li>
                </ul>

                <p class="checklist-note">
                    📌 The other parent is alive. Pick the one that applies: If they are involved, provide their consent + a Serious and Compelling Reasons Statement. If they are alive but not involved, provide Proof of Sole Responsibility instead.
                </p>
            `;
        }

        // Child Funding - own money / loan / combination
                if (thisChildFunding.includes("own")) {
            html += `
                <ul>
                    <li>☐ Main Applicant's Bank Statements (for Child)</li>
                </ul>

                <p class="checklist-note">
                    📌 Bank statements in the main Student's name, showing funds held for the child for 28 days. Dependant maintenance is £845 per month if the main Student studies in London, or £680 per month outside London, for up to 9 months. This is in addition to the main Student's own maintenance and any other dependants.
                </p>
            `;
        }

                if (thisChildFunding.includes("loan")) {
            html += `
                <ul>
                    <li>☐ Student Loan Letter (covers Child)</li>
                </ul>

                <p class="checklist-note">
                    📌 Loan letter must show it covers your dependant child and the amount available for the child. Dependant maintenance is £845 per month if the main Student studies in London, or £680 per month outside London, for up to 9 months.
                </p>
            `;
        }

                if (thisChildFunding.includes("combination")) {
            html += `
                <div class="checklist-note">
                    📌 <strong>Combination:</strong> Provide evidence for each source you are using to make up the total required maintenance amount for your child. Dependant maintenance is £845 per month if the main Student studies in London, or £680 per month outside London, for up to 9 months. Total across all sources must meet this amount.
                </div>
            `;
        }

        // Sponsorship Cover for Child - only if that key exists in this run
                const childSponsor = String(answers["childSponsorshipCover_" + i] || answers["childGovernmentMaintenance_" + i] || answers.childSponsorshipCover || answers.childGovernmentMaintenance || "");
        if (childSponsor.includes("Yes")) {
            html += `
                <ul>
                    <li>☐ Official Financial Sponsor Letter (covers Child)</li>
                </ul>

                <p class="checklist-note">
                    📌 Your sponsor letter must explicitly say it covers your dependant child. Most sponsorships cover the student only. Only use this if your letter explicitly says it covers your dependant.
                </p>
            `;
        }

                // Age 16-17 - Proof of address / not independent
                if (thisChildAge.includes("16")) {
            html += `
                <ul>
                    <li>☐ Proof of Address in Home Country - Child Not Living an Independent Life (Child 16-17)</li>
                </ul>

                <p class="checklist-note">
                    📌 ${independentNote}
                </p>
            `;
        }

        // Translations for Child
                if (thisChildTranslations === "Yes") {
            html += `
                <ul>
                    <li>☐ Certified Translations (Child documents)</li>
                </ul>

                <p class="checklist-note">
                    📌 Any child document not in English or Welsh must have a certified translation with translator's name, signature, contact details, and confirmation of accuracy.
                </p>
            `;
        }
    }

    return html;
}


/* ===========================
   RENDER QUESTION
=========================== */

function renderQuestion() {

        const question = dedActive
    ? dependantEligibilityQuestions[dedQuestionIndex]
    : dependantActive
        ? dependantSpouseQuestions[dependantQuestionIndex]
        : childrenActive
            ? dependantChildrenQuestions[childrenQuestionIndex]
            : (insertedQuestion || questions[currentQuestion]);
                // Remember the real path for Back button (children only)
                        const storageKey = childrenActive ? question.id + "_" + currentChildIndex : question.id;
                        
    if (childrenActive) {
        const lastHistory = childrenHistory[childrenHistory.length - 1];
        if (!lastHistory || lastHistory.q !== childrenQuestionIndex || lastHistory.child !== currentChildIndex) {
            childrenHistory.push({ q: childrenQuestionIndex, child: currentChildIndex });
        }
    }
    
        // Remember the real path for Back button (partner only)
    if (dependantActive) {
        const lastDepHistory = dependantHistory[dependantHistory.length - 1];
        if (!lastDepHistory || lastDepHistory !== dependantQuestionIndex) {
            dependantHistory.push(dependantQuestionIndex);
        }
    }

            let childLabel = "this child";
    if (totalChildrenCount > 1) {
        const ordinals = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
        const word = ordinals[currentChildIndex - 1] || currentChildIndex;
        childLabel = `the ${word} child`;
    }
    questionTitle.textContent = (question.title || question.question || "").replaceAll("[CHILD]", childLabel).replaceAll("[X]", currentChildIndex);

        questionDescription.textContent = (question.description || "").replaceAll("[CHILD]", childLabel).replaceAll("[X]", currentChildIndex);

        questionNumber.textContent = dedActive
    ? `DED ${dedQuestionIndex + 1}`
    : dependantActive
        ? dependantQuestionIndex + 1
        : childrenActive
            ? `Child ${currentChildIndex} - ${childrenQuestionIndex + 1}`
            : currentQuestion + 1;

    if (
    !dedActive &&
    !dependantActive &&
    currentQuestion === questions.length - 1 &&
    !insertedQuestion
) {

    if (dependantEligible) {

        nextBtn.textContent = "Next";

    } else {

        nextBtn.textContent = "Generate My Checklist";

    }

} else {

    nextBtn.textContent = "Next";

}

    progressFill.style.width = dedActive
? ((dedQuestionIndex + 1) / dependantEligibilityQuestions.length) * 100 + "%"
: dependantActive
    ? ((dependantQuestionIndex + 1) / dependantSpouseQuestions.length) * 100 + "%"
    : childrenActive
        ? ((childrenQuestionIndex + 1) / dependantChildrenQuestions.length) * 100 + "%"
        : ((currentQuestion + 1) / questions.length) * 100 + "%";

    questionOptions.innerHTML = "";

    question.options.forEach(option => {

        const label = document.createElement("label");
        
                const displayOption = option.replaceAll("[CHILD]", childLabel).replaceAll("[X]", currentChildIndex);

        label.className = "optionLabel";

                const checked =
            answers[storageKey] === option ? "checked" : "";

        label.innerHTML = `
            <input
                type="radio"
                name="${question.id}"
                value="${option}"
                ${checked}>
            ${displayOption}
        `;

        questionOptions.appendChild(label);

        const radio = label.querySelector("input");

                radio.addEventListener("change", () => {

            answers[storageKey] = radio.value;

        });

    });

}

function showEnglishVerification() {

    const proceed = confirm(
`You selected "Not sure" for your English language evidence.

Check your CAS. It should state how your English language ability was assessed.

For a Student Visa, you may be able to prove your English by:

• Being assessed by your education provider for degree-level study, for example using WAEC/NECO, normal IELTS, another test, or previous study accepted by your provider, or

• Passing an approved Secure English Language Test (SELT), or

• Using a degree taught in English. If your degree was awarded outside the UK or Ireland, this requires an Ecctis assessment confirming that the qualification is equivalent to a UK bachelor's degree or higher and was taught in English.

If you are still unsure, you can continue and we'll include guidance in your personalised checklist.

Tap "OK" to continue and review this later.

Tap "Cancel" to go back and select your English language evidence.`
);

    if (proceed) {

        currentQuestion++;

        renderQuestion();

    }

}

function showCASVerification() {

    const goBack = confirm(
`You indicated that you have not yet received your Confirmation of Acceptance for Studies (CAS).

Your CAS contains important information needed to determine your UK Student Visa requirements, including whether additional documents such as an ATAS certificate may be required.

To generate an accurate personalised checklist, please return after your CAS has been issued.

Tap "OK" to exit the questionnaire.

Tap "Cancel" to go back and update your answer.`
 );

    if (goBack) {

    landingPage.style.display = "block";

    questionPage.style.display = "none";

    checklistPage.style.display = "none";

    currentQuestion = 0;

    insertedQuestion = null;

    branchHistory = [];

    Object.keys(answers).forEach(key => delete answers[key]);

}

}

function showATASVerification() {

    const proceed = confirm(
`You selected "I'm not sure" for the ATAS certificate.

Your Confirmation of Acceptance for Studies (CAS) will clearly state whether an ATAS certificate is required.

Before submitting your UK Student Visa application, please check your CAS or contact your education provider.

If you're still unsure, you can continue and we'll remind you to verify this in your personalised checklist.

Tap "OK" to continue.

Tap "Cancel" to go back and review your answer.`
    );

    if (proceed) {

        currentQuestion++;

        renderQuestion();

    }

}

function showDEDEligibleResult() {

    dependantEligible = true;

    alert(
`Based on the information you provided, you appear to meet the requirements to bring your dependant(s) with you to the UK under the Student visa route.

Your dependant questionnaire will come after you complete the main applicant's questionnaire.

Separate checklists will be provided for you and your dependant(s).

Tap "OK" to continue with the main applicant's questionnaire.`
    );

    dedActive = false;

    dedQuestionIndex = 0;

    dedRoute = null;

    currentQuestion = 4;

    renderQuestion();

}

function showDEDIneligibleResult() {

    dependantEligible = false;

    const proceed = confirm(
`Based on the information you provided, you do not currently meet the requirements to bring dependant(s) with you under the UK Student visa route.

Your answers did not establish either of the eligibility routes required under the current UK immigration rules.

If you still wish to complete the Student visa questionnaire, you can continue with the main applicant's questionnaire. However, a dependant checklist will not be generated from this eligibility result.

Tap "OK" to continue with the Student visa questionnaire.

Tap "Cancel" to exit and return to the start page.`
    );

    if (proceed) {

        dedActive = false;

        dedQuestionIndex = 0;

        dedRoute = null;

        currentQuestion = 4;

        renderQuestion();

    } else {

        dedActive = false;

        dedQuestionIndex = 0;

        dedRoute = null;

        currentQuestion = 0;

        questionPage.style.display = "none";

        landingPage.style.display = "block";

    }

}

function showEcctisVerification() {

    const proceed = confirm(
`You indicated that you intend to use a degree taught in English as your English language evidence, but you do not currently have an Ecctis reference.

If your qualification requires Ecctis confirmation for UKVI purposes, your application may be incomplete.

Press "OK" to continue. Your checklist will include the Ecctis Reference Number as a required document.

Press "Cancel" to return and update your answer.`
    );

    if (proceed) {

    branchHistory.push(insertedQuestion);

    insertedQuestion = null;

    currentQuestion++;

    renderQuestion();

}

}

function showDEDGovernmentSponsorshipVerification() {

    alert(
        "Please verify your sponsorship details.\n\n" +
        "To qualify under the government-sponsored route, " +
        "your scholarship or sponsorship must be funded and " +
        "provided by the UK government or your national government. " +
        "Check your official sponsorship documentation to confirm " +
        "who is providing the funding.\n\n" +
        "Important: Funding from a university, employer, private " +
        "organisation, family member, or other non-government " +
        "source does not by itself satisfy this government-sponsored " +
        "route."
    );

}

function showDEDGovernmentCourseLengthVerification() {

    alert(
        "Please verify your course length.\n\n" +
        "To qualify under the government-sponsored route, " +
        "your Student visa course must be a full-time course " +
        "lasting 6 months or longer. Check your CAS or official " +
        "course information to confirm the duration of your course."
    );

}

function showDEDPostgraduateLevelVerification() {

    alert(
        "Please verify your course level.\n\n" +
        "For the postgraduate dependant route, your course must " +
        "be at postgraduate level (RQF level 7 or above). Check " +
        "your CAS or official course information to confirm the " +
        "qualification level of your course."
    );

}

function showDEDPostgraduateLengthVerification() {

    alert(
        "Please verify your course duration.\n\n" +
        "For the postgraduate dependant route, your full-time " +
        "postgraduate course must last 9 months or longer. " +
        "Check your CAS or official course information to " +
        "confirm the duration of your course."
    );

}

function showDEDPostgraduateTypeVerification() {

    alert(
        "Please verify your course type.\n\n" +
        "For courses starting on or after 1 January 2024, " +
        "the postgraduate dependant route requires your course " +
        "to be a PhD or other doctorate, or a research-based " +
        "higher degree. Check your CAS or official course " +
        "information to confirm the type of postgraduate course " +
        "you are studying."
    );

}

paymentBackBtn.addEventListener("click", () => {
    paymentPage.style.display = "none";
    questionPage.style.display = "flex";

    // Main-only: DED failed / no dependants -> last Main question
    if (dependantEligible === false || answers.family === "No, just me" || !answers.family) {
        dedActive = false;
        dependantActive = false;
        childrenActive = false;
        currentQuestion = questions.length - 1;
        renderQuestion();
        return;
    }

    // Family: Partner + Children -> last Children question (Children were last)
    if (answers.family === "Yes, my partner and child(ren)") {
        dedActive = false;
        dependantActive = false;
        childrenActive = true;
        childrenQuestionIndex = dependantChildrenQuestions.length - 1;
        currentChildIndex = totalChildrenCount;
        renderQuestion();
        return;
    }

    // Partner only -> last Partner question
    if (answers.family === "Yes, my partner") {
        dedActive = false;
        dependantActive = true;
        childrenActive = false;
        dependantQuestionIndex = dependantSpouseQuestions.length - 1;
        renderQuestion();
        return;
    }

    // Children only -> last Children question
    dedActive = false;
    dependantActive = false;
    childrenActive = true;
    childrenQuestionIndex = dependantChildrenQuestions.length - 1;
    currentChildIndex = totalChildrenCount;
    renderQuestion();
});

function showPaymentSummary() {

    summaryVisa.textContent = answers.visaRoute || "-";


    /* ===========================
       MAIN APPLICANT ONLY
       =========================== */

    if (
        dependantEligible === false
    ) {

        summaryApplicant.textContent =
            "Just me";

        summaryPrice.textContent =
            "₦2,500";

        return;

    }


    /* ===========================
       DEPENDANT-ELIGIBLE APPLICATION
       =========================== */

    if (
        answers.family === "No, just me"
    ) {

        summaryApplicant.textContent =
            "Just me";

        summaryPrice.textContent =
            "₦2,500";

    } else if (
        answers.family === "Yes, my partner"
    ) {

        summaryApplicant.textContent =
            "Me and partner";

        summaryPrice.textContent =
            "₦4,500";

    } else if (
        answers.family === "Yes, my child(ren)"
    ) {

        summaryApplicant.textContent =
            "Me and child(ren)";

        summaryPrice.textContent =
            "₦4,000";

    } else if (
        answers.family ===
        "Yes, my partner and child(ren)"
    ) {

        summaryApplicant.textContent =
            "Me, partner and child(ren)";

        summaryPrice.textContent =
            "₦5,000";

    } else {

        summaryApplicant.textContent =
            answers.family || "-";

    }

}

payBtn.addEventListener("click", () => {

    const name = customerName.value.trim();
const email = customerEmail.value.trim();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailPattern.test(email)) {
    alert("Please enter a valid email address.");
    customerEmail.focus();
    return;
}

if (name === "") {
    alert("Please enter your full name.");
    customerName.focus();
    return;
}

if (email === "") {
    alert("Please enter your email address.");
    customerEmail.focus();
    return;
}

            let amount = 2500;

    const fam = String(answers.family || "");

    if (fam.includes("partner") && fam.includes("child")) {
        amount = 5000;
    }
    else if (fam.includes("partner")) {
        amount = 4500;
    }
    else if (fam.includes("child")) {
        amount = 4000;
    }

           if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
            console.log("Local preview: skipping Paystack");
            generateChecklist();
            return;
        }
 const handler = PaystackPop.setup({

        key: PAYSTACK_PUBLIC_KEY,

        email: email,

        amount: amount * 100,

        currency: "NGN",

        callback: function (response) {

            generateChecklist();

            console.log(response);

        },

        onClose: function () {

            alert("Payment cancelled.");

        }

    });

    handler.openIframe();

});