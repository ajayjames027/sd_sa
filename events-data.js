const NEXUS_EVENTS = [
    // TECHNICAL EVENTS
    {
        id: 'tech-pitch',
        name: 'Tech Pitch',
        category: 'Technical',
        duration: '4 Minutes',
        staffInCharge: 'Dr. Banumathi',
        teamSize: 'Individual or Team',
        tagline: 'Present an innovative technology idea, problem, solution & practical use.',
        rules: [
            'Each participant or team must present an innovative idea related to technology.',
            'The presentation must be completed within 4 minutes.',
            'Participants should explain the problem, proposed solution, key features and practical use of the idea.',
            'The presentation must be original. Plagiarism or copying another participant’s idea is not allowed.',
            'Participants must maintain professional language and behaviour during the event.',
            'The judges’ decision will be final.'
        ]
    },
    {
        id: 'prompt-master',
        name: 'Prompt Master',
        category: 'Technical',
        duration: '20 Minutes',
        staffInCharge: 'Ms. Merlin Sofia',
        teamSize: 'Individual',
        tagline: 'Craft clear, creative, and specific AI prompts for the announced task.',
        rules: [
            'Participants must create prompts based on the task or topic announced by the event coordinators.',
            'The prompt must be clear, relevant and specific to the given task.',
            'Participants must complete and submit their prompts within the allotted 20 minutes.',
            'Only the permitted tools and resources announced by the coordinators may be used.',
            'Using another participant’s prompt or copying ready-made prompts is not allowed.',
            'Prompts will be evaluated based on clarity, creativity, relevance and the quality of the output.',
            'The judges’ decision will be final.'
        ]
    },
    {
        id: 'brain-not-found',
        name: 'Brain Not Found',
        category: 'Technical',
        duration: '40 Minutes',
        staffInCharge: 'Dr. Francis Julee Rajam',
        teamSize: 'Individual or Team of 2',
        tagline: '4 Rounds: Mind Glitch, Logic Error, System Crash & Error 404.',
        rules: [
            'The event consists of four rounds: Mind Glitch, Logic Error, System Crash and Error 404.',
            'Participants may compete individually or in teams of two, as decided during registration.',
            'Each question must be answered within the time announced by the coordinators (approximately 15–20 seconds).',
            'Correct answers will receive 10 points. No points will be awarded for incorrect answers.',
            'Mobile phones, internet access and outside assistance are not permitted during the rounds.',
            'In case of a tie, a surprise puzzle or tie-breaker question will be conducted.',
            'The participant or team with the highest total score will be declared the winner. The judges’ decision will be final.'
        ]
    },
    {
        id: 'quiz',
        name: 'Quiz',
        category: 'Technical',
        duration: '30 Minutes',
        staffInCharge: 'Dr. V. A. Jane',
        teamSize: '2–3 Members',
        tagline: 'Test your knowledge in programming, technology, computers & IT concepts.',
        rules: [
            'Each team must consist of 2–3 members.',
            'Questions will cover programming, technology, computers, and IT concepts.',
            'Participants must answer within the allotted time.',
            'Use of mobile phones or external assistance is strictly prohibited.',
            'The quiz master’s decision will be final.'
        ]
    },

    // NON-TECHNICAL EVENTS
    {
        id: 'treasure-hunt',
        name: 'Treasure Hunt',
        category: 'Non-Technical',
        duration: '1 Hour',
        staffInCharge: 'Dr. V. A. Jane',
        teamSize: 'Team (as decided by coordinators)',
        tagline: 'Decode clues in order and race against time across the campus.',
        rules: [
            'Participants must take part in teams, with the team size decided by the event coordinators.',
            'Each team must follow the clues in the given order to find the next location or item.',
            'Teams must not skip clues, disturb other teams or take clues belonging to another team.',
            'Participants must not damage college property or enter restricted areas.',
            'Mobile phones or outside help may be used only if specifically permitted by the coordinators.',
            'Teams must report to the event coordinators after completing the hunt.',
            'The team that completes the hunt correctly in the shortest time will be considered for the prize. The coordinators’ decision will be final.'
        ]
    },
    {
        id: 'ipl-auction',
        name: 'IPL Auction',
        category: 'Non-Technical',
        duration: '1 Hour 30 Mins',
        staffInCharge: 'Mr. Joel Smith',
        teamSize: '3–4 Members (Max 8 Teams)',
        tagline: 'Build a 7-player IPL squad within a ₹100 Crore virtual budget.',
        rules: [
            'Team Formation: Each team must consist of 3–4 members representing one IPL franchise (maximum 8 teams).',
            'Auction Budget: Every team receives a virtual budget of ₹100 Crore and must not exceed it.',
            'Player Auction: Real IPL cricketers categorized as Batsmen, Bowlers, All-rounders, and Wicketkeepers with predefined base prices.',
            'Bidding Rules: Minimum bid increment is ₹1 Crore. Once accepted by the auctioneer, a bid cannot be withdrawn.',
            'Squad Formation: Each team must purchase exactly 7 players — 2 Batsmen, 2 Bowlers, 2 All-rounders, and 1 Wicketkeeper.',
            'General: Mobile phones and external electronic devices are not permitted. Collusion or unfair bidding leads to disqualification.',
            'Winner Selection: Based on squad balance, strategic bidding, budget management, and completion of required squad composition.'
        ]
    },
    {
        id: 'corporate-walk',
        name: 'Corporate Walk',
        category: 'Non-Technical',
        duration: '4 Minutes',
        staffInCharge: 'Ms. Merlin Sofia',
        teamSize: '5 Members per Team',
        tagline: 'Showcase corporate attire, confidence, coordination & stage presence.',
        rules: [
            'Each team must consist of 5 members.',
            'Each team will be given 4 minutes to complete its walk and presentation.',
            'Participants should follow a professional and corporate dress code suitable for the theme.',
            'The team should maintain proper coordination, confidence, posture and stage presence.',
            'Participants must avoid inappropriate language, gestures or behaviour.',
            'Teams must report and be ready when their turn is announced.',
            'Judging may be based on presentation, confidence, coordination, creativity and overall professional appearance.',
            'The judges’ decision will be final.'
        ]
    },
    {
        id: 'esports',
        name: 'E-Sports (Free Fire)',
        category: 'Non-Technical',
        duration: 'Tournament',
        staffInCharge: 'Ms. Geno Cinthia',
        teamSize: '4 Players per Team',
        tagline: 'Squad up in Free Fire and battle for the top points.',
        rules: [
            'FREE FIRE ESPORTS TOURNAMENT: Each team must consist of 4 players.',
            'All participants must register before the event.',
            'Players must join the match using their registered Free Fire accounts.',
            'Hacking, cheating, or using third-party applications is strictly prohibited.',
            'Players must follow the instructions given by the event coordinators.',
            'Abusive language, misbehaviour, and unfair gameplay are not allowed.',
            'Players must join the match room within the given time.',
            'Any team violating the rules will be disqualified.',
            'Winners will be selected based on match performance and points.',
            'The organizers’ decision will be final.'
        ]
    }
];

const GENERAL_INSTRUCTIONS = [
    'Each student is permitted to participate in a maximum of THREE (3) events only.',
    'College ID cards are mandatory for all participants. Participants must carry their ID cards throughout the symposium.',
    'Participants must report to the event venue on time. Late arrivals may not be permitted to participate.',
    'Both pre-registration and on-spot registration facilities are available for participants.',
    'On-spot registration is subject to seat availability and approval from the event coordinators.',
    'Only registered participants are allowed to participate in the respective events.',
    'Participants must strictly follow the rules and regulations of each event.',
    'Team members must remain the same throughout the event. Any changes must be approved by the organizers.',
    'Participants are responsible for bringing their own laptops, mobile phones, or other required materials, wherever applicable.',
    'Use of unfair means or any form of malpractice will lead to disqualification.',
    'Participants must maintain discipline and respect the organizers, judges, and fellow participants.',
    'Any technical issues or difficulties must be immediately reported to the event coordinators.',
    'Participants must cooperate with the event coordinators and follow the instructions given by them.',
    'Participants must strictly adhere to the time limits allotted for each event.',
    'Participants must not interrupt or disturb other ongoing events.',
    'The organizers will not be responsible for any personal belongings lost or damaged during the symposium.',
    'Any damage to the venue or equipment caused by participants will be their responsibility.',
    'The decision of the judges and organizers will be final, and no arguments or appeals will be entertained.'
];
