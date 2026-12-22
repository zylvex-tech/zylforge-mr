/**
 * Depth content for the home page.
 *
 * The home route renders `site/HomeRC2.tsx` first, and these sections render
 * below it. The component already covers the four directions, the availability
 * summary, the workflows, the media boundary, the AERI initiative, the
 * location and the closing call to action. Repeating any of that would be a
 * defect, so this file does a different job: it is the orientation a first-time
 * visitor needs and the component does not provide.
 *
 * Concretely, it explains what the site is and is not, who each direction is
 * for, how to read a status label, what is built versus planned, why the site
 * publishes its limitations and absences, how to weigh a claim, what private
 * review means, where to start by situation, how the directions relate to one
 * another and to Zylvex Technologies, and finally what the home page does not
 * establish.
 *
 * Claim discipline follows `docs/website/STATUS_MAPPING.md`. Engineering is in
 * development, ZylCode is planned, Learn is an educational preview, and the
 * services are human-delivered work that begins with a scope review. Nothing
 * here claims a released capability, a price, a date, a customer, a case study,
 * a certification or a count, and the website prepares a local draft only.
 */
import type { PageContent } from "../types";

export const homeDepth: PageContent[] = [
  {
    path: "/",
    title:
      "Engineering from intent to execution. Fabrication job packs you can commission today, and an engineering platform in development.",
    eyebrow: "ZylForge · A Zylvex Technologies product",
    description:
      "Fabrication job packs you can commission today, and a deterministic engineering platform in active development: intent, approval, kernel execution, measurement and evidence.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What this site is, and what it is not",
        body: "This is the public front door to a company in private review. It explains a direction, publishes the status of each part of it, and offers one route that reaches a person.",
        paragraphs: [
          "ZylForge is presented here as an engineering platform in the making: a physical-engineering direction, a software direction, an education direction and a human-delivered service. What the site publishes is the shape of that work and an honest label on how far each part has travelled. It is not a shopfront, nothing on it is for sale, and no order can be placed.",
          "The site is also not a product download. There is no installer to fetch, no account to create and no trial to begin. The desktop engineering work is in development, the software direction is planned, and the learning material is an educational preview. A visitor who arrives expecting a released application will not find one, and the site would rather say so on its first page than let the expectation build and be corrected later.",
          "What the site does offer today is narrower and more concrete. It offers a way to assemble a fabrication brief locally, in the browser, and a route to a human who reviews that brief and agrees a scope. That is a service conversation rather than a software transaction, and it is the only thing here that a visitor can actually complete from start to finish.",
          "It is worth being plain about the audience. This page is written for people who need to judge whether a direction is worth following: a workshop deciding whether to engage, an engineer reading a specification, a teacher or institution considering material, and a software team watching a planned tool. The site assumes you would rather read a limitation than a slogan, and it is written on that assumption.",
        ],
        items: [
          "No product download, installer or trial",
          "No account, sign-in or stored profile",
          "No prices, quotations or order placement",
          "No uploads, submissions or automatic acceptance",
          "No release dates or delivery promises",
        ],
        links: [
          ["Review the four directions", "/products/"],
          ["Read the service route", "/services/"],
          ["Check the release status", "/releases/"],
        ],
      },
      {
        heading: "Who each direction is for, in plain terms",
        body: "Four directions sit under one name, and each answers a different kind of need. Read them as separate doors rather than as tiers of a single product.",
        paragraphs: [
          "The engineering direction is for people who make physical parts and need the reasoning around a part to survive from requirement to review. It is aimed at design and manufacturing work: capturing intent, keeping assumptions visible, and inspecting a model rather than trusting a result. It is in development. A workshop or an engineering office is the natural reader, and there is no released version to install.",
          "ZylCode is for software teams. It is a planned workflow that keeps a project question, a change and the checks around that change connected, so that a result can be inspected rather than merely reported. It is planned and not available. A software team reading this page today should treat it as a description of intent and should not schedule work around it.",
          "Learn is for students, educators and institutions. It presents engineering ideas in short educational form and is offered as a preview, which means the material is being shown ahead of any wider release. It is teaching material, not a fabrication-grade model, and it does not stand in for a validated engineering result. Individuals and institutions read the same pages today, and the material is the same for both.",
          "Services are for anyone with a real fabrication job and a brief they can describe. This is human-delivered work: a person reviews the brief, agrees the scope and prepares the deliverable. It is the direction that reaches a visitor soonest, because it does not depend on a released product. Everything else on the site grows from the same evidence habit.",
        ],
        links: [
          ["Engineering", "/products/zylforge-engineering/"],
          ["ZylCode", "/products/zylcode/"],
          ["Learn", "/products/zylforge-learn/"],
          ["Services", "/services/"],
        ],
      },
      {
        heading: "How to read a status label",
        body: "A status label on this site describes evidence rather than quality. It answers one question: how far has this been checked?",
        paragraphs: [
          "Three labels appear. UNVERIFIED means the work exists in some form but has not been shown to work in a way this site can stand behind. PLANNED means the direction is described and intended but not built to a standard that could be shown. PREVIEW means something real can be seen, in a limited scope, ahead of any wider release. None of the three is a synonym for finished, and none of them is a promise.",
          "The label is deliberately blunt. It would be easier to write 'coming soon' and let a reader imagine a date, and many sites do exactly that. This one uses the blunt word because a reader who understands the label will not be surprised later. When a label reads UNVERIFIED, the honest reading is that the capability is not available, whatever the surrounding description suggests about direction.",
          "Status also travels with the claim. Where a capability is named, the page tries to name what would raise it: a runtime record, a reviewed capture, or an approval this site does not yet hold. A reader who wants to test the label can follow the link from the claim to the page that explains the standard behind it, and judge the label against that standard rather than against the prose.",
          "One consequence is worth stating plainly. Because the labels are honest, a scan of this site looks cautious rather than exciting, and a visitor who is used to launch pages may read that caution as weakness. It is not. A cautious label that turns out to be accurate is worth more to a reader than an enthusiastic one that has to be withdrawn six weeks later.",
        ],
        links: [
          ["How status is decided", "/evidence/"],
          ["Known limitations", "/limitations/"],
          ["Current status summary", "/status/"],
          ["What each label means", "/evidence/"],
        ],
      },
      {
        heading: "What is built today, and what is only planned",
        body: "The honest summary is short. One human-delivered route is open, and everything described as a product is in development or planned.",
        paragraphs: [
          "Engineering is in development, and that phrase covers the whole of it: geometry and modelling work, analysis, manufacturing preparation and drawings. Each carries the UNVERIFIED label, which means none of it is offered as a working capability. The direction is described because it is being built, not because it can be used, and there is no download waiting behind the description.",
          "ZylCode is planned. Its tooling exists in development, but the honest state is small: a set of executable tools, a smaller tested subset, and none that has passed independent verification. The site does not publish a count, because a count is itself a claim and no claim here has been approved. What a reader should take away is simple: ZylCode is not ready to be relied on.",
          "Learn is a preview. Some educational material can be seen now, and it is labelled as a preview so that a reader knows it is being shown ahead of a wider release. It is not a course with a certificate, and it is not an accredited programme. Treat it as an introduction to ideas, not as training that qualifies anyone for anything.",
          "Services are the open route. A brief can be prepared in the browser, and a person can review it. Nothing is submitted automatically and nothing is accepted automatically. The other three directions are the reason the service exists, and the service is what a visitor can use today; it is the only part of the platform that does not depend on a product being finished first.",
        ],
        links: [
          ["Release status", "/releases/"],
          ["Roadmap direction", "/roadmap/"],
          ["Compare the directions", "/products/compare/"],
        ],
      },
      {
        heading:
          "Why this site publishes its limitations, and how to weigh what remains",
        body: "Publishing a limitation is a cost rather than a courtesy. This section explains why the site pays that cost, and how a reader should judge the claims that survive it.",
        paragraphs: [
          "A limitations page makes a company easier to attack. A competitor can quote it back, and a reader can use it to decide not to engage. The alternative is to stay quiet about what does not work and let a visitor discover it later, which is cheaper in the short term and worse in every way that matters. This site chooses the more expensive habit.",
          "For the owner, the cost is real and mostly commercial. It is harder to sell a direction when the same page says what is missing, and it is slower to answer a question when the honest answer is 'not yet'. The site accepts that trade because the alternative is a claim that has to be withdrawn, and a withdrawn claim costs a reader's trust, which is harder to recover than a slow answer.",
          "How should a reader weigh what remains? Ask three questions of any statement here. Does it describe an artefact or an outcome? An artefact can be inspected, while an outcome needs a record. Is it dated, because a statement about the past is stronger than a prediction? And what would make it false? If nothing could, it is not a claim worth trusting.",
          "Absence is published for the same reason as limitation. Where a page cannot show a capture, a record or an approval, it says so rather than leaving a gap that a reader might fill with an assumption. A stated absence is a fact a reader can work with; a silent one is a trap, and it usually springs after someone has already made a decision on the strength of it.",
        ],
        links: [
          ["Known limitations", "/limitations/"],
          ["Known-limitations register", "/limitations/"],
          ["Evidence standard", "/evidence/"],
          ["Data boundaries", "/trust/"],
        ],
      },
      {
        heading: "What private review means for you",
        body: "The site is in private review. That state changes what a visitor can do here, and it is worth understanding before you rely on anything you read.",
        paragraphs: [
          "Private review means the material is being checked before it is promoted as public. Nothing here has been deployed, and no product has been released. The direction, the service route and the educational preview are being examined by the people who own them, and the labels reflect that examination rather than a settled, finished position. A reader should treat it as a draft still being argued over, not a statement that has been signed off.",
          "For a visitor, the practical effect is that this is a reading site rather than a doing site. You can read the direction, follow the status of each part and prepare a brief. You cannot download, order, pay, upload or submit. There is no account to create, and no form here sends anything onward without you taking that step yourself.",
          "The state is also temporary by design. A label that reads UNVERIFIED or PLANNED is a position that can move when the evidence behind it moves. What will change is the label, and only when a record exists to justify the change. What will not change is the habit of showing the label in the first place, whatever it reads.",
          "What a visitor should not expect is a schedule. The site does not publish dates and it will not guess at one, because a date is the easiest promise to make and the easiest to break. A direction that is planned is planned until it is not, and the site would rather leave the timing open than name a day it cannot hold.",
        ],
        links: [
          ["Data boundaries", "/trust/"],
          ["Privacy", "/privacy/"],
          ["Security", "/security/"],
        ],
      },
      {
        heading: "Where to begin, by situation",
        body: "The right first step depends on who you are. These are the shortest honest routes from a situation to a next action.",
        paragraphs: [
          "A workshop or a small manufacturer should begin with the brief. If there is a real job with dimensions, material and quantity, the fastest route to a useful conversation is to prepare that brief and take it to a scope review. Everything a workshop needs settled is settled in that conversation, not on this page, and the brief is what makes the conversation short.",
          "An engineer should begin with the status rather than the description. Read what is in development and what is planned, then decide whether the direction matches the work you already do. There is no released tool to evaluate here, so the honest use of this site is to judge the direction and to watch the labels as they move over time.",
          "A student or a teacher should begin with the learning preview and treat it as an introduction to ideas. It shows concepts; it does not certify anyone. An institution considering participation should read the education pages and the company pages together, and should expect that any programme claim would need its own reviewed record before it could be relied on.",
          "A software team should begin by reading ZylCode as a direction and stopping there. It is planned, its tooling is in development, and none of it has passed independent verification. A team that wants to be ready can read the workflow description and follow its status. A team that needs a working tool today should look elsewhere until the label changes.",
        ],
        links: [
          ["Workshops", "/solutions/workshops/"],
          ["Engineers", "/solutions/engineers/"],
          ["Manufacturers", "/solutions/manufacturers/"],
          ["Software teams", "/solutions/software-teams/"],
          ["Universities", "/solutions/universities/"],
          ["Students", "/solutions/students/"],
          ["Government programmes", "/solutions/government-programmes/"],
        ],
      },
      {
        heading:
          "How the four directions relate, and where Zylvex Technologies sits",
        body: "The four directions are not four products. They are one engineering idea applied to four kinds of work, held by one company.",
        paragraphs: [
          "Engineering and ZylCode are the two build directions: one for physical work, one for software. Learn is the teaching direction, and it borrows from both so that the ideas behind them can be shown to people who do not yet build anything. Services is the human direction, and it is where the other three first meet a real job and a real brief.",
          "The shared thread is an evidence habit. Each direction is asked to keep the input, the process and the evidence in view, so that a result can be inspected rather than merely asserted. That habit is why the labels exist, and it is the same whether the subject is a bracket, a change to a program or a lesson about units.",
          "Zylvex Technologies is the company behind the work. ZylForge is the engineering platform, ZylCode is the software direction, and the learning initiative sits alongside them under the same ownership. The site speaks for Zylvex as a whole, which is why it tries not to let one direction borrow credibility from another. Each direction is accountable for its own record, and a strength in one is not offered as a reason to trust another.",
          "A reader should hold the directions apart when judging them. A working service route does not make the planned software available, and a preview lesson does not make the engineering direction usable. Each carries its own label, and each should be weighed on its own record rather than on the reputation of the group. That separation is the whole point of labelling each part instead of the whole.",
        ],
        links: [
          ["The company", "/company/"],
          ["Zylvex Technologies", "/company/zylvex-technologies/"],
          ["Contact", "/contact/"],
        ],
      },
      {
        heading: "What this home page does not establish",
        body: "A closing statement of what this page, and the site behind it, does not prove.",
        paragraphs: [
          "This page does not establish that any product exists, works or is available. It describes a direction and the state of work within it. No capability named here has been released, and no reader should treat a description as a demonstration. If you need something that runs today, this page is the wrong place to look, and it says so deliberately.",
          "It does not establish a price, a turnaround, a delivery commitment or a date. No cost is quoted, no time is promised and no schedule is offered, and nothing on the site should be read as an estimate. Scope, deliverable and timing are settled in a human review, and only there, because a page cannot agree terms with a reader.",
          "It does not establish a customer, a completed job, a case study or a certification. No outcome is claimed on behalf of anyone, and no conformance to any standard is asserted. A reader looking for proof of delivered work will not find it here, because the record that would support such a proof has not been made yet, and the absence is the honest answer.",
          "It does not establish that the site is finished. Private review means the material is still being checked, and the labels will move as records are added. What the page does establish is narrower and deliberate: a direction, an honest status for each part of it, and a route to a person who can answer a real question about a real job.",
        ],
        links: [
          ["Questions, with sources", "/faq/"],
          ["Prepare a Job Pack brief", "/request-job-pack/"],
          ["Contact", "/contact/"],
        ],
      },
    ],
  },
];
