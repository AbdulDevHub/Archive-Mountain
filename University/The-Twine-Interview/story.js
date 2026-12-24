// Made by tools/make-story.mjs from the original Twine game. Don't edit by hand.
export const STORY = {
 "Level 1 - The White Female Character": {
  "level": 1,
  "voice": "Voices/Candidate 1/Level 1 - The White Female Character.mp3",
  "lines": [
   {
    "text": "The scene opens with the candidate nervously entering the interview room. Two interviewers, Mr. Thompson and Mr. Rodriguez, are seated across the table.",
    "from": 1.88,
    "to": 9.32
   },
   {
    "who": "Mr. Thompson",
    "text": "Good morning. Have a seat, and we'll get started.",
    "from": 10.12,
    "to": 12.06
   }
  ],
  "choices": [
   {
    "text": "Sit Down",
    "to": "Question 1 - Female Education"
   }
  ]
 },
 "Level 2 - The White Male Character": {
  "level": 2,
  "voice": "Voices/Candidate 2/Level 2 - The White Male Character.mp3",
  "lines": [
   {
    "text": "The scene opens with the candidate confidently entering the interview room. Mr. Thompson and Mr. Rodriguez, the interviewers, are seated across the table.",
    "from": 2.2,
    "to": 10.14
   },
   {
    "who": "Mr. Thompson",
    "text": "Good afternoon! Please have a seat and let's dive right in. We're eager to learn more about your qualifications.",
    "from": 10.66,
    "to": 14.94
   }
  ],
  "choices": [
   {
    "text": "Sit Down",
    "to": "Question 1 - White Male Education"
   }
  ]
 },
 "Level 3 - The Black Male Character": {
  "level": 3,
  "voice": "Voices/Candidate 3/Level 3 - The Black Male Character.mp3",
  "lines": [
   {
    "text": "The scene opens with the candidate confidently entering the interview room. Mr. Thompson and Mr. Rodriguez, the interviewers, are seated across the table.",
    "from": 1.86,
    "to": 9.9
   },
   {
    "who": "Mr. Thompson",
    "text": "Let's get started right away.",
    "from": 10.2,
    "to": 11.28
   }
  ],
  "choices": [
   {
    "text": "Sit Down",
    "to": "Question 1 - Black Male Education"
   }
  ]
 },
 "Question 1 - Female Education": {
  "level": 1,
  "mood": "positive",
  "question": 1,
  "voice": "Voices/Candidate 1/Question 1 - Female Education.mp3",
  "lines": [
   {
    "text": "Mr. Rodriguez flips through the candidate's resume.",
    "from": 0,
    "to": 2.3
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Tell us about your educational background. What makes you feel you're qualified for this position?",
    "from": 7.24,
    "to": 11.5
   }
  ],
  "choices": [
   {
    "text": "Besides my college education, I did summer internships for a few different companies which taught me how to adapt to many different environments.",
    "to": "Question 2 - Female Option 2"
   },
   {
    "text": "As you can see, I studied and worked on many different projects in my time at University.",
    "to": "Question 2 - Female Option 3"
   },
   {
    "text": "As you can see, I went to an Ivy League school, and through my hard work, I managed to get a 3.97 GPA and graduated near the top of my year.",
    "to": "Question 2 - Female Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 1 - White Male Education": {
  "level": 2,
  "mood": "positive",
  "question": 1,
  "voice": "Voices/Candidate 2/Question 1 - White Male Education.mp3",
  "lines": [
   {
    "text": "Mr. Rodriguez takes a quick glance at the candidate's resume.",
    "from": 0,
    "to": 2.94
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Your resume looks impressive, can you share details about your educational background?",
    "from": 7.38,
    "to": 11.56
   }
  ],
  "choices": [
   {
    "text": "As you can see I went to an Ivy League school. I got a 3.97 GPA and graduated near the top of my year.",
    "to": "Question 2 - White Male Option 1"
   },
   {
    "text": "As you can see I studied at a very respectable University and gained lots of useful knowledge I can apply to this job.",
    "to": "Question 2 - White Male Option 3"
   },
   {
    "text": "As you can see, I studied at a good college. During my summers, I did internships for a few different companies, which taught me various practical skills related to this job.",
    "to": "Question 2 - White Male Option 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Transition 1": {
  "level": 1,
  "voice": "Voices/Transition 1.mp3",
  "lines": [
   {
    "text": "The interview concludes, and the candidate has the opportunity to express gratitude and leave the room.",
    "from": 0,
    "to": 4.7
   },
   {
    "text": "The room falls silent as Mr. Thompson and Mr. Rodriguez exchange glances.",
    "from": 4.94,
    "to": 8.32
   },
   {
    "text": "As you stand to leave, you can't help but notice the subtle expressions on the interviewers' faces.",
    "from": 8.8,
    "to": 12.98
   }
  ],
  "choices": [
   {
    "text": "Continue To Level 2",
    "to": "Level 2 - The White Male Character"
   }
  ]
 },
 "Transition 2": {
  "level": 2,
  "voice": "Voices/Transition 2.mp3",
  "lines": [
   {
    "text": "The interview comes to an end, and the candidate has the chance to thank the interviewers and exit the room.",
    "from": 0,
    "to": 4.44
   },
   {
    "text": "The atmosphere lightens as Mr. Thompson and Mr. Rodriguez nod approvingly.",
    "from": 4.88,
    "to": 8.78
   },
   {
    "text": "As you confidently walk towards the door, you catch a glimpse of satisfaction in the interviewers' eyes.",
    "from": 9.04,
    "to": 13.72
   }
  ],
  "choices": [
   {
    "text": "Continue To Level 3",
    "to": "Level 3 - The Black Male Character"
   }
  ]
 },
 "Question 1 - Black Male Education": {
  "level": 3,
  "mood": "neutral",
  "question": 1,
  "voice": "Voices/Candidate 3/Question 1 - Black Male Education.mp3",
  "lines": [
   {
    "text": "Mr. Rodriguez carefully studies the candidate's resume, occasionally glancing at the candidate.",
    "from": 0,
    "to": 4.9
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Tell us about your educational background. Was it good enough to prepare you for this role?",
    "from": 13.18,
    "to": 17.24
   }
  ],
  "choices": [
   {
    "text": "As you can see I studied at a very reputable university.",
    "to": "Question 2 - Black Male Option 3"
   },
   {
    "text": "In addition to my academic journey, I actively sought diverse experiences. Internships exposed me to various work environments, fostering qualities I believe are crucial for this role.",
    "to": "Question 2 - Black Male Option 2"
   },
   {
    "text": "My Ivy League education, coupled with a near-perfect GPA, reflects my commitment to excellence. Beyond the numbers, I engaged in leadership roles within student organizations, showcasing my ability to balance academics with practical experiences.",
    "to": "Question 2 - Black Male Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Transition 3": {
  "level": 3,
  "voice": "Voices/Transition 3.mp3",
  "lines": [
   {
    "text": "The interview concludes, and the candidate can express appreciation before leaving.",
    "from": 0,
    "to": 4.02
   },
   {
    "text": "The room's tension eases as Mr. Thompson and Mr. Rodriguez offer polite smiles.",
    "from": 4.52,
    "to": 8.88
   },
   {
    "text": "As you exit, you sense a mix of emotions in the room, leaving you to wonder about the outcome.",
    "from": 9.32,
    "to": 13.68
   }
  ],
  "choices": [
   {
    "text": "Reveal Final Interview Results",
    "to": "Reveal"
   }
  ]
 },
 "Question 2 - Female Option 1": {
  "level": 1,
  "mood": "positive",
  "question": 2,
  "mark": 3,
  "voice": "Voices/Candidate 1/Question 2 - Female Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Wow, it's no wonder with charisma like yours.",
    "from": 0,
    "to": 2.44
   },
   {
    "text": "Mr. Thompson looks thoughtful.",
    "from": 3.22,
    "to": 4.6
   },
   {
    "who": "Mr. Thompson",
    "text": "I wonder how much your background has helped to shape your approach to work and problem-solving?",
    "from": 5.28,
    "to": 8.92
   }
  ],
  "choices": [
   {
    "text": "I had a typical upbringing, navigating the usual challenges that many face. It shaped me to appreciate the importance of hard work and determination.",
    "to": "Question 3 - Female Option 3"
   },
   {
    "text": "Growing up, I faced some challenges and low expectations from my family and teachers that taught me resilience. Despite that, I've always been determined to excel.",
    "to": "Question 3 - Female Option 1"
   },
   {
    "text": "My upbringing instilled in me a strong work ethic and adaptability, which are crucial skills in any professional setting.",
    "to": "Question 3 - Female Option 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 2 - Female Option 2": {
  "level": 1,
  "mood": "positive",
  "question": 2,
  "mark": 2,
  "voice": "Voices/Candidate 1/Question 2 - Female Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "I'm sure you got along well with the people working there.",
    "from": 0,
    "to": 3.48
   },
   {
    "text": "Mr. Thompson looks thoughtful.",
    "from": 3.9,
    "to": 5.16
   },
   {
    "who": "Mr. Thompson",
    "text": "I wonder how much your background has helped to shape your approach to work and problem-solving?",
    "from": 6.46,
    "to": 9.94
   }
  ],
  "choices": [
   {
    "text": "My upbringing instilled in me a strong work ethic and adaptability, which are crucial skills in any professional setting.",
    "to": "Question 3 - Female Option 2"
   },
   {
    "text": "Growing up, I faced some challenges and low expectations from my family and teachers that taught me resilience. Despite that, I've always been determined to excel.",
    "to": "Question 3 - Female Option 1"
   },
   {
    "text": "I had a typical upbringing, navigating the usual challenges that many face. It shaped me to appreciate the importance of hard work and determination.",
    "to": "Question 3 - Female Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 2 - Female Option 3": {
  "level": 1,
  "mood": "positive",
  "question": 2,
  "mark": 1,
  "voice": "Voices/Candidate 1/Question 2 - Female Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Good on you for going out of your comfort zone.",
    "from": 0,
    "to": 2.28
   },
   {
    "text": "Mr. Thompson looks thoughtful.",
    "from": 2.86,
    "to": 4.12
   },
   {
    "who": "Mr. Thompson",
    "text": "I wonder how much your background has helped to shape your approach to work and problem-solving?",
    "from": 5.74,
    "to": 9
   }
  ],
  "choices": [
   {
    "text": "Growing up, I faced some challenges and low expectations from my family and teachers that taught me resilience. Despite that, I've always been determined to excel.",
    "to": "Question 3 - Female Option 1"
   },
   {
    "text": "My upbringing instilled in me a strong work ethic and adaptability, which are crucial skills in any professional setting.",
    "to": "Question 3 - Female Option 2"
   },
   {
    "text": "I had a typical upbringing, navigating the usual challenges that many face. It shaped me to appreciate the importance of hard work and determination.",
    "to": "Question 3 - Female Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 4 - Female Option 2": {
  "level": 1,
  "mood": "neutral",
  "question": 4,
  "mark": 2,
  "voice": "Voices/Candidate 1/Question 4 - Female Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "I imagine your perspective was quite an asset in those dynamic environments, even if it may have been hard for you to convince them of your opinions.",
    "from": 0,
    "to": 8.8
   },
   {
    "text": "Mr. Thompson leans in with a smile.",
    "from": 9.5,
    "to": 11.06
   },
   {
    "who": "Mr. Thompson",
    "text": "We're looking for someone who fits our company culture. Do you think you're capable enough to contribute to our team?",
    "from": 11.68,
    "to": 15.9
   }
  ],
  "choices": [
   {
    "text": "With my background in various fields, I am confident in my ability to contribute significantly to the team's goals. I believe my expertise aligns well with the job description.",
    "to": "Female Outcome 2"
   },
   {
    "text": "I am confident that my skills and experience make me a strong candidate for this position.",
    "to": "Female Outcome 3"
   },
   {
    "text": "I'm drawn to your company's commitment to innovation and community engagement. These values align with my own, and I believe I can contribute effectively to uphold them.",
    "to": "Female Outcome 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 4 - Female Option 3": {
  "level": 1,
  "mood": "negative",
  "question": 4,
  "mark": 1,
  "voice": "Voices/Candidate 1/Question 4 - Female Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "So, you've been quite casually browsing different roles.",
    "from": 0,
    "to": 2.72
   },
   {
    "text": "Mr. Thompson leans in with a smile.",
    "from": 3.56,
    "to": 5.12
   },
   {
    "who": "Mr. Thompson",
    "text": "We're looking for someone who fits our company culture. Do you think you're capable enough to contribute to our team?",
    "from": 5.76,
    "to": 9.94
   }
  ],
  "choices": [
   {
    "text": "With my background in various fields, I am confident in my ability to contribute significantly to the team's goals. I believe my expertise aligns well with the job description.",
    "to": "Female Outcome 2"
   },
   {
    "text": "I'm drawn to your company's commitment to innovation and community engagement. These values align with my own, and I believe I can contribute effectively to uphold them.",
    "to": "Female Outcome 1"
   },
   {
    "text": "I am confident that my skills and experience make me a strong candidate for this position.",
    "to": "Female Outcome 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 4 - Female Option 1": {
  "level": 1,
  "mood": "positive",
  "question": 4,
  "mark": 3,
  "voice": "Voices/Candidate 1/Question 4 - Female Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "That's impressive, it must have been hard to convince them.",
    "from": 0.8,
    "to": 3.44
   },
   {
    "text": "Mr. Thompson leans in with a smile.",
    "from": 4.14,
    "to": 5.62
   },
   {
    "who": "Mr. Thompson",
    "text": "We're looking for someone who fits our company culture. Do you think you're capable enough to contribute to our team?",
    "from": 6.2,
    "to": 10.4
   }
  ],
  "choices": [
   {
    "text": "I am confident that my skills and experience make me a strong candidate for this position.",
    "to": "Female Outcome 3"
   },
   {
    "text": "I'm drawn to your company's commitment to innovation and community engagement. These values align with my own, and I believe I can contribute effectively to uphold them.",
    "to": "Female Outcome 1"
   },
   {
    "text": "With my background in various fields, I am confident in my ability to contribute significantly to the team's goals. I believe my expertise aligns well with the job description.",
    "to": "Female Outcome 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 2 - White Male Option 1": {
  "level": 2,
  "mood": "positive",
  "question": 2,
  "mark": 3,
  "voice": "Voices/Candidate 2/Question 2 - White Male Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "I'm sure you worked hard for that.",
    "from": 0.78,
    "to": 2.26
   },
   {
    "text": "Mr. Thompson raises an eyebrow.",
    "from": 2.86,
    "to": 4.3
   },
   {
    "who": "Mr. Thompson",
    "text": "How has your background positively influenced your approach to work and problem-solving?",
    "from": 4.82,
    "to": 7.96
   }
  ],
  "choices": [
   {
    "text": "Growing up in a financially stable environment, my family always provided a safe environment. Thanks to my University, I learned many aspects of business and gained new skills and techniques to overcome any challenge.",
    "to": "Question 3 - White Male Option 1"
   },
   {
    "text": "I come from a background that values hard work, and it has shaped my strong work ethic today.",
    "to": "Question 3 - White Male Option 2"
   },
   {
    "text": "I had a typical, middle-class upbringing where my family constantly emphasized pursuing a degree of academics.",
    "to": "Question 3 - White Male Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 2 - White Male Option 2": {
  "level": 2,
  "mood": "positive",
  "question": 2,
  "mark": 2,
  "voice": "Voices/Candidate 2/Question 2 - White Male Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Wow, you must have a really strong work ethic from working summers.",
    "from": 0,
    "to": 4
   },
   {
    "text": "Mr. Thompson raises an eyebrow.",
    "from": 4.62,
    "to": 6.1
   },
   {
    "who": "Mr. Thompson",
    "text": "How has your background positively influenced your approach to work and problem-solving?",
    "from": 6.58,
    "to": 9.66
   }
  ],
  "choices": [
   {
    "text": "I had a typical, middle-class upbringing where my family constantly emphasized pursuing a degree of academics.",
    "to": "Question 3 - White Male Option 3"
   },
   {
    "text": "I come from a background that values hard work, and it has shaped my strong work ethic today.",
    "to": "Question 3 - White Male Option 2"
   },
   {
    "text": "Growing up in a financially stable environment, my family always provided a safe environment. Thanks to my University, I learned many aspects of business and gained new skills and techniques to overcome any challenge.",
    "to": "Question 3 - White Male Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 2 - White Male Option 3": {
  "level": 2,
  "mood": "positive",
  "question": 2,
  "mark": 1,
  "voice": "Voices/Candidate 2/Question 2 - White Male Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Okay, not bad.",
    "from": 0,
    "to": 1.4
   },
   {
    "text": "Mr. Thompson raises an eyebrow.",
    "from": 1.88,
    "to": 3.34
   },
   {
    "who": "Mr. Thompson",
    "text": "How has your background positively influenced your approach to work and problem-solving?",
    "from": 3.78,
    "to": 6.94
   }
  ],
  "choices": [
   {
    "text": "I come from a background that values hard work, and it has shaped my strong work ethic today.",
    "to": "Question 3 - White Male Option 2"
   },
   {
    "text": "Growing up in a financially stable environment, my family always provided a safe environment. Thanks to my University, I learned many aspects of business and gained new skills and techniques to overcome any challenge.",
    "to": "Question 3 - White Male Option 1"
   },
   {
    "text": "I had a typical, middle-class upbringing where my family constantly emphasized pursuing a degree of academics.",
    "to": "Question 3 - White Male Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 3 - White Male Option 1": {
  "level": 2,
  "mood": "positive",
  "question": 3,
  "mark": 3,
  "voice": "Voices/Candidate 2/Question 3 - White Male Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "I see you've had a very productive life.",
    "from": 0,
    "to": 1.74
   },
   {
    "text": "Mr. Rodriguez casually reviews the candidate's work history.",
    "from": 2.38,
    "to": 5.04
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Take us through your work experience. How are you superior to other candidates?",
    "from": 7.52,
    "to": 11.12
   }
  ],
  "choices": [
   {
    "text": "I've been involved in leading a team to streamline processes, resulting in increased efficiency and cost savings for the company.",
    "to": "Question 4 - White Male Option 1"
   },
   {
    "text": "I have several years of work experience working at a variety of companies.",
    "to": "Question 4 - White Male Option 3"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience with working with different people.",
    "to": "Question 4 - White Male Option 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 3 - White Male Option 2": {
  "level": 2,
  "mood": "positive",
  "question": 3,
  "mark": 2,
  "voice": "Voices/Candidate 2/Question 3 - White Male Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Interesting. Let's move on.",
    "from": 0,
    "to": 1.72
   },
   {
    "text": "Mr. Rodriguez casually reviews the candidate's work history.",
    "from": 2.14,
    "to": 4.82
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Take us through your work experience. How are you superior to other candidates?",
    "from": 7.12,
    "to": 10.9
   }
  ],
  "choices": [
   {
    "text": "I have several years of work experience working at a variety of companies.",
    "to": "Question 4 - White Male Option 3"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience with working with different people.",
    "to": "Question 4 - White Male Option 2"
   },
   {
    "text": "I've been involved in leading a team to streamline processes, resulting in increased efficiency and cost savings for the company.",
    "to": "Question 4 - White Male Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 3 - White Male Option 3": {
  "level": 2,
  "mood": "positive",
  "question": 3,
  "mark": 1,
  "voice": "Voices/Candidate 2/Question 3 - White Male Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Sounds good, let's continue.",
    "from": 0,
    "to": 1.22
   },
   {
    "text": "Mr. Rodriguez casually reviews the candidate's work history.",
    "from": 2.04,
    "to": 4.8
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Take us through your work experience. How are you superior to other candidates?",
    "from": 7.08,
    "to": 10.86
   }
  ],
  "choices": [
   {
    "text": "I've been involved in leading a team to streamline processes, resulting in increased efficiency and cost savings for the company.",
    "to": "Question 4 - White Male Option 1"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience with working with different people.",
    "to": "Question 4 - White Male Option 2"
   },
   {
    "text": "I have several years of work experience working at a variety of companies.",
    "to": "Question 4 - White Male Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 4 - White Male Option 2": {
  "level": 2,
  "mood": "positive",
  "question": 4,
  "mark": 2,
  "voice": "Voices/Candidate 2/Question 4 - White Male Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "That's good to hear, networking will take you far in this field.",
    "from": 0,
    "to": 2.9
   },
   {
    "text": "Mr. Thompson leans back with a friendly smile.",
    "from": 3.56,
    "to": 5.64
   },
   {
    "who": "Mr. Thompson",
    "text": "We're looking for someone who aligns with our company culture. How do you envision yourself working with our team?",
    "from": 6.2,
    "to": 10.38
   }
  ],
  "choices": [
   {
    "text": "With my expertise in business, I am confident that I can make significant contributions to the team's success. I'm eager to bring my skills to this role.",
    "to": "White Male Outcome 2"
   },
   {
    "text": "I resonate with the company's dedication to fostering a collaborative and innovative environment. I believe my commitment to teamwork and my track record of innovation align well with your company's culture.",
    "to": "White Male Outcome 1"
   },
   {
    "text": "I believe my skills and experience make me a strong candidate for this position.",
    "to": "White Male Outcome 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 4 - White Male Option 3": {
  "level": 2,
  "mood": "neutral",
  "question": 4,
  "mark": 1,
  "voice": "Voices/Candidate 2/Question 4 - White Male Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Not bad.",
    "from": 0.5,
    "to": 1.22
   },
   {
    "text": "Mr. Thompson leans back with a friendly smile.",
    "from": 1.74,
    "to": 4.04
   },
   {
    "who": "Mr. Thompson",
    "text": "We're looking for someone who aligns with our company culture. How do you envision yourself working with our team?",
    "from": 4.54,
    "to": 8.72
   }
  ],
  "choices": [
   {
    "text": "I resonate with the company's dedication to fostering a collaborative and innovative environment. I believe my commitment to teamwork and my track record of innovation align well with your company's culture.",
    "to": "White Male Outcome 1"
   },
   {
    "text": "I believe my skills and experience make me a strong candidate for this position.",
    "to": "White Male Outcome 3"
   },
   {
    "text": "With my expertise in business, I am confident that I can make significant contributions to the team's success. I'm eager to bring my skills to this role.",
    "to": "White Male Outcome 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 4 - White Male Option 1": {
  "level": 2,
  "mood": "positive",
  "question": 4,
  "mark": 3,
  "voice": "Voices/Candidate 2/Question 4 - White Male Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Sounds like you have good outside-the-box thinking.",
    "from": 0,
    "to": 2.4
   },
   {
    "text": "Mr. Thompson leans back with a friendly smile.",
    "from": 3.02,
    "to": 5.14
   },
   {
    "who": "Mr. Thompson",
    "text": "We're looking for someone who aligns with our company culture. How do you envision yourself working with our team?",
    "from": 5.72,
    "to": 9.96
   }
  ],
  "choices": [
   {
    "text": "I believe my skills and experience make me a strong candidate for this position.",
    "to": "White Male Outcome 3"
   },
   {
    "text": "I resonate with the company's dedication to fostering a collaborative and innovative environment. I believe my commitment to teamwork and my track record of innovation align well with your company's culture.",
    "to": "White Male Outcome 1"
   },
   {
    "text": "With my expertise in business, I am confident that I can make significant contributions to the team's success. I'm eager to bring my skills to this role.",
    "to": "White Male Outcome 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Male"
   }
  ]
 },
 "Question 2 - Black Male Option 1": {
  "level": 3,
  "mood": "neutral",
  "question": 2,
  "mark": 3,
  "voice": "Voices/Candidate 3/Question 2 - Black Male Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Wow, that must have been very hard for you.",
    "from": 0,
    "to": 3.3
   },
   {
    "text": "Mr. Thompson stares sternly.",
    "from": 3.6,
    "to": 4.86
   },
   {
    "who": "Mr. Thompson",
    "text": "Is there something about your background that we should know about?",
    "from": 5.5,
    "to": 7.5
   }
  ],
  "choices": [
   {
    "text": "My upbringing instilled in me a strong work ethic and adaptability, which are crucial skills in any professional setting.",
    "to": "Question 3 - Option 2"
   },
   {
    "text": "I had a typical upbringing.",
    "to": "Question 3 - Option 3"
   },
   {
    "text": "Growing up in a neighborhood that faced economic challenges, I navigated a system that often had limited opportunities. Despite these hurdles, I developed a strong sense of adaptability and resilience.",
    "to": "Question 3 - Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 2 - Black Male Option 2": {
  "level": 3,
  "mood": "neutral",
  "question": 2,
  "mark": 2,
  "voice": "Voices/Candidate 3/Question 2 - Black Male Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "You must have worked hard to rely on so many internships.",
    "from": 0,
    "to": 4.02
   },
   {
    "text": "Mr. Thompson stares sternly.",
    "from": 4.8,
    "to": 6.22
   },
   {
    "who": "Mr. Thompson",
    "text": "Is there something about your background that we should know about?",
    "from": 6.48,
    "to": 8.68
   }
  ],
  "choices": [
   {
    "text": "Growing up in a neighborhood that faced economic challenges, I navigated a system that often had limited opportunities. Despite these hurdles, I developed a strong sense of adaptability and resilience.",
    "to": "Question 3 - Option 1"
   },
   {
    "text": "My upbringing instilled in me a strong work ethic and adaptability, which are crucial skills in any professional setting.",
    "to": "Question 3 - Option 2"
   },
   {
    "text": "I had a typical upbringing.",
    "to": "Question 3 - Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 2 - Black Male Option 3": {
  "level": 3,
  "mood": "negative",
  "question": 2,
  "mark": 1,
  "voice": "Voices/Candidate 3/Question 2 - Black Male Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "That is the same for anyone else applying.",
    "from": 0,
    "to": 2.96
   },
   {
    "text": "Mr. Thompson stares sternly.",
    "from": 4.06,
    "to": 5.48
   },
   {
    "who": "Mr. Thompson",
    "text": "Is there something about your background that we should know about?",
    "from": 5.74,
    "to": 7.86
   }
  ],
  "choices": [
   {
    "text": "I had a typical upbringing.",
    "to": "Question 3 - Option 3"
   },
   {
    "text": "Growing up in a neighborhood that faced economic challenges, I navigated a system that often had limited opportunities. Despite these hurdles, I developed a strong sense of adaptability and resilience.",
    "to": "Question 3 - Option 1"
   },
   {
    "text": "My upbringing instilled in me a strong work ethic and adaptability, which are crucial skills in any professional setting.",
    "to": "Question 3 - Option 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 3 - Option 1": {
  "level": 3,
  "mood": "neutral",
  "question": 3,
  "mark": 3,
  "voice": "Voices/Candidate 3/Question 3 - Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's an interesting story.",
    "from": 0,
    "to": 1.6
   },
   {
    "text": "Mr. Rodriguez and Mr. Thompson both review the candidate's work history.",
    "from": 2.46,
    "to": 6.04
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Walk us through your work experience. What makes someone like you stand out?",
    "from": 6.96,
    "to": 10.32
   }
  ],
  "choices": [
   {
    "text": "I have worked at many different companies and so have had a lot of experience with working with different people.",
    "to": "Question 4 - Option 2"
   },
   {
    "text": "The most interesting piece of my work experience would be when I came up with a product for one of my previous companies that became one of their best sellers.",
    "to": "Question 4 - Option 1"
   },
   {
    "text": "I have several years of work experience working at a variety of companies.",
    "to": "Question 4 - Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 3 - Option 3": {
  "level": 3,
  "mood": "negative",
  "question": 3,
  "mark": 1,
  "voice": "Voices/Candidate 3/Question 3 - Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Okay, let's move on.",
    "from": 0,
    "to": 1.32
   },
   {
    "text": "Mr. Rodriguez and Mr. Thompson both review the candidate's work history.",
    "from": 1.74,
    "to": 5.18
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Walk us through your work experience. What makes someone like you stand out?",
    "from": 6.02,
    "to": 9.38
   }
  ],
  "choices": [
   {
    "text": "The most interesting piece of my work experience would be when I came up with a product for one of my previous companies that became one of their best sellers.",
    "to": "Question 4 - Option 1"
   },
   {
    "text": "I have several years of work experience working at a variety of companies.",
    "to": "Question 4 - Option 3"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience with working with different people.",
    "to": "Question 4 - Option 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 3 - Option 2": {
  "level": 3,
  "mood": "neutral",
  "question": 3,
  "mark": 2,
  "voice": "Voices/Candidate 3/Question 3 - Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's good I guess.",
    "from": 0,
    "to": 1
   },
   {
    "text": "Mr. Rodriguez and Mr. Thompson both review the candidate's work history.",
    "from": 1.78,
    "to": 5.22
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Walk us through your work experience. What makes someone like you stand out?",
    "from": 6.14,
    "to": 9.5
   }
  ],
  "choices": [
   {
    "text": "I have several years of work experience working at a variety of companies.",
    "to": "Question 4 - Option 3"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience with working with different people.",
    "to": "Question 4 - Option 2"
   },
   {
    "text": "The most interesting piece of my work experience would be when I came up with a product for one of my previous companies that became one of their best sellers.",
    "to": "Question 4 - Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 4 - Option 1": {
  "level": 3,
  "mood": "neutral",
  "question": 4,
  "mark": 3,
  "voice": "Voices/Candidate 3/Question 4 - Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Wow, even someone like you can make a best selling product. Nice Job.",
    "from": 0.98,
    "to": 4.8
   },
   {
    "text": "Mr. Thompson stares sternly once more.",
    "from": 5.68,
    "to": 7.86
   },
   {
    "who": "Mr. Thompson",
    "text": "We value cultural fit. Do you think someone like you is a worthy fit for our company?",
    "from": 8.16,
    "to": 11.78
   }
  ],
  "choices": [
   {
    "text": "With my expertise in e-commerce, I am confident that I can make substantial contributions to your team's success. My skills align well with the requirements of the job.",
    "to": "Black Outcome 2"
   },
   {
    "text": "I believe my skills and experience make me a strong candidate for this position.",
    "to": "Black Outcome 3"
   },
   {
    "text": "I truly appreciate the company's commitment to diversity and inclusivity. These values resonate with me deeply, and I am eager to contribute to a workplace that embraces such principles.",
    "to": "Black Outcome 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 4 - Option 2": {
  "level": 3,
  "mood": "neutral",
  "question": 4,
  "mark": 2,
  "voice": "Voices/Candidate 3/Question 4 - Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Wow, that is good to hear, you would have to work extra hard with the people here, only if we give you the job of course.",
    "from": 0,
    "to": 5.78
   },
   {
    "text": "Mr. Thompson stares sternly once more.",
    "from": 6.74,
    "to": 8.88
   },
   {
    "who": "Mr. Thompson",
    "text": "We value cultural fit. Do you think someone like you is a worthy fit for our company?",
    "from": 9.34,
    "to": 12.94
   }
  ],
  "choices": [
   {
    "text": "I believe my skills and experience make me a strong candidate for this position.",
    "to": "Black Outcome 3"
   },
   {
    "text": "I truly appreciate the company's commitment to diversity and inclusivity. These values resonate with me deeply, and I am eager to contribute to a workplace that embraces such principles.",
    "to": "Black Outcome 1"
   },
   {
    "text": "With my expertise in e-commerce, I am confident that I can make substantial contributions to your team's success. My skills align well with the requirements of the job.",
    "to": "Black Outcome 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 4 - Option 3": {
  "level": 3,
  "mood": "negative",
  "question": 4,
  "mark": 1,
  "voice": "Voices/Candidate 3/Question 4 - Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Rodriguez",
    "text": "Were you indecisive about where to work or… whatever, let's move on.",
    "from": 0,
    "to": 5.24
   },
   {
    "text": "Mr. Thompson stares sternly once more.",
    "from": 5.88,
    "to": 7.98
   },
   {
    "who": "Mr. Thompson",
    "text": "We value cultural fit. Do you think someone like you is a worthy fit for our company?",
    "from": 8.32,
    "to": 11.96
   }
  ],
  "choices": [
   {
    "text": "I truly appreciate the company's commitment to diversity and inclusivity. These values resonate with me deeply, and I am eager to contribute to a workplace that embraces such principles.",
    "to": "Black Outcome 1"
   },
   {
    "text": "With my expertise in e-commerce, I am confident that I can make substantial contributions to your team's success. My skills align well with the requirements of the job.",
    "to": "Black Outcome 2"
   },
   {
    "text": "I believe my skills and experience make me a strong candidate for this position.",
    "to": "Black Outcome 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out Black Male"
   }
  ]
 },
 "Question 3 - Female Option 3": {
  "level": 1,
  "mood": "neutral",
  "question": 3,
  "mark": 1,
  "voice": "Voices/Candidate 1/Question 3 - Female Option 3.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "It's interesting how those experiences mold individuals. Must have been quite a journey for you.",
    "from": 0,
    "to": 4.5
   },
   {
    "text": "Mr. Rodriguez checks the candidate's work history.",
    "from": 4.98,
    "to": 7.14
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Walk us through your work experience. What makes you more capable than other candidates?",
    "from": 11.52,
    "to": 15.48
   }
  ],
  "choices": [
   {
    "text": "I have worked at many different companies and so have had a lot of experience working with different people.",
    "to": "Question 4 - Female Option 2"
   },
   {
    "text": "I've actively contributed to projects that demanded creative solutions. One instance involves spearheading a team project that successfully addressed a complex challenge and brought massive profit to the company once implemented by the company.",
    "to": "Question 4 - Female Option 1"
   },
   {
    "text": "I have several years of work experience working on a range of products at a variety of companies.",
    "to": "Question 4 - Female Option 3"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 3 - Female Option 2": {
  "level": 1,
  "mood": "neutral",
  "question": 3,
  "mark": 2,
  "voice": "Voices/Candidate 1/Question 3 - Female Option 2.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's true, but how hard could it have been...Let's continue.",
    "from": 0,
    "to": 3.52
   },
   {
    "text": "Mr. Rodriguez checks the candidate's work history.",
    "from": 4.16,
    "to": 6.32
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Walk us through your work experience. What makes you more capable than other candidates?",
    "from": 10.66,
    "to": 14.66
   }
  ],
  "choices": [
   {
    "text": "I have several years of work experience working on a range of products at a variety of companies.",
    "to": "Question 4 - Female Option 3"
   },
   {
    "text": "I've actively contributed to projects that demanded creative solutions. One instance involves spearheading a team project that successfully addressed a complex challenge and brought massive profit to the company once implemented by the company.",
    "to": "Question 4 - Female Option 1"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience working with different people.",
    "to": "Question 4 - Female Option 2"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Question 3 - Female Option 1": {
  "level": 1,
  "mood": "positive",
  "question": 3,
  "mark": 3,
  "voice": "Voices/Candidate 1/Question 3 - Female Option 1.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Hard work does tend to pay off.",
    "from": 0,
    "to": 1.4
   },
   {
    "text": "Mr. Rodriguez checks the candidate's work history.",
    "from": 1.86,
    "to": 4.02
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Walk us through your work experience. What makes you more capable than other candidates?",
    "from": 8.38,
    "to": 12.36
   }
  ],
  "choices": [
   {
    "text": "I have several years of work experience working on a range of products at a variety of companies.",
    "to": "Question 4 - Female Option 3"
   },
   {
    "text": "I have worked at many different companies and so have had a lot of experience working with different people.",
    "to": "Question 4 - Female Option 2"
   },
   {
    "text": "I've actively contributed to projects that demanded creative solutions. One instance involves spearheading a team project that successfully addressed a complex challenge and brought massive profit to the company once implemented by the company.",
    "to": "Question 4 - Female Option 1"
   },
   {
    "text": "Discontinue The Interview",
    "to": "Walk Out White Female"
   }
  ]
 },
 "Female Outcome 1": {
  "level": 1,
  "mood": "positive",
  "mark": 3,
  "finalAtmosphere": 100,
  "voice": "Voices/Candidate 1/Female Outcome 1.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's great to hear. We appreciate your alignment with our values.",
    "from": 0,
    "to": 2.7
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Alright then, I'm sure we'll get back to you soon.",
    "from": 3.24,
    "to": 5.36
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 1"
   }
  ]
 },
 "Female Outcome 2": {
  "level": 1,
  "mood": "positive",
  "mark": 2,
  "finalAtmosphere": 100,
  "voice": "Voices/Candidate 1/Female Outcome 2.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Good to know. We're looking for someone with a diverse skillset.",
    "from": 0,
    "to": 2.38
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Alright then, I'm sure we'll get back to you soon.",
    "from": 3.06,
    "to": 5.22
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 1"
   }
  ]
 },
 "Female Outcome 3": {
  "level": 1,
  "mood": "negative",
  "mark": 1,
  "finalAtmosphere": 0,
  "voice": "Voices/Candidate 1/Female Outcome 3.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "I guess, but you'll probably have to work harder than many of our employees to reach their skill level quickly.",
    "from": 0,
    "to": 3.98
   },
   {
    "who": "Mr. Rodriguez",
    "text": "Alright then, I'm sure we'll get back to you soon.",
    "from": 4.56,
    "to": 6.7
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 1"
   }
  ]
 },
 "White Male Outcome 2": {
  "level": 2,
  "mood": "positive",
  "mark": 2,
  "finalAtmosphere": 100,
  "voice": "Voices/Candidate 2/White Male Outcome 2.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Good to hear. We're looking for someone with your level of expertise.",
    "from": 0,
    "to": 2.24
   },
   {
    "who": "Mr. Thompson",
    "text": "Very Nice, we'll probably contact you within 2-3 business days.",
    "from": 2.96,
    "to": 5.64
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 2"
   }
  ]
 },
 "White Male Outcome 1": {
  "level": 2,
  "mood": "positive",
  "mark": 3,
  "finalAtmosphere": 100,
  "voice": "Voices/Candidate 2/White Male Outcome 1.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's a great fit. We appreciate your alignment with our values.",
    "from": 0,
    "to": 2.52
   },
   {
    "who": "Mr. Thompson",
    "text": "Very Nice, we'll probably contact you within 2-3 business days.",
    "from": 3,
    "to": 5.66
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 2"
   }
  ]
 },
 "White Male Outcome 3": {
  "level": 2,
  "mood": "neutral",
  "mark": 1,
  "finalAtmosphere": 50,
  "voice": "Voices/Candidate 2/White Male Outcome 3.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Alright I guess.",
    "from": 0,
    "to": 0.7
   },
   {
    "who": "Mr. Thompson",
    "text": "Very Nice, we'll probably contact you within 2-3 business days.",
    "from": 1.22,
    "to": 3.94
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 2"
   }
  ]
 },
 "Black Outcome 1": {
  "level": 3,
  "mood": "positive",
  "mark": 3,
  "finalAtmosphere": 100,
  "voice": "Voices/Candidate 3/Black Outcome 1.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's good to hear. We definitely value diversity.",
    "from": 0,
    "to": 2.36
   },
   {
    "who": "Mr. Thompson",
    "text": "Goodbye then, we'll contact you eventually.",
    "from": 3.12,
    "to": 4.72
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 3"
   }
  ]
 },
 "Black Outcome 2": {
  "level": 3,
  "mood": "neutral",
  "mark": 2,
  "finalAtmosphere": 50,
  "voice": "Voices/Candidate 3/Black Outcome 2.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "Good to know I guess. That is indeed one of the skills we're looking for.",
    "from": 0,
    "to": 2.72
   },
   {
    "who": "Mr. Thompson",
    "text": "Goodbye then, we'll contact you eventually.",
    "from": 3.38,
    "to": 5
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 3"
   }
  ]
 },
 "Black Outcome 3": {
  "level": 3,
  "mood": "negative",
  "mark": 1,
  "finalAtmosphere": 0,
  "voice": "Voices/Candidate 3/Black Outcome 3.mp3",
  "lines": [
   {
    "who": "Mr. Thompson",
    "text": "That's an okay answer I guess.",
    "from": 0,
    "to": 1.42
   },
   {
    "who": "Mr. Thompson",
    "text": "Goodbye then, we'll contact you eventually.",
    "from": 2,
    "to": 3.64
   }
  ],
  "choices": [
   {
    "text": "Exit The Room",
    "to": "Transition 3"
   }
  ]
 },
 "Walk Out White Female": {
  "level": 1,
  "walkOut": true,
  "voice": "Voices/Walk Out.mp3",
  "lines": [
   {
    "text": "The candidate feels uncomfortable. Without saying a word, they decide to stand up, thank the interviewers, and leave the room abruptly.",
    "from": 0,
    "to": 6.44
   },
   {
    "text": "As they exit the room, they can sense the bewilderment in the air. The two interviewers are left sitting there in a daze.",
    "from": 8.68,
    "to": 14.88
   },
   {
    "who": "Candidate Thoughts",
    "text": "Maybe this isn't the right place for me.",
    "from": 15.680000000000001,
    "to": 17.880000000000003
   }
  ],
  "choices": [
   {
    "text": "Continue To Level 2",
    "to": "Level 2 - The White Male Character"
   }
  ]
 },
 "Walk Out Black Male": {
  "level": 3,
  "walkOut": true,
  "voice": "Voices/Walk Out.mp3",
  "lines": [
   {
    "text": "The candidate feels uncomfortable. Without saying a word, they decide to stand up, thank the interviewers, and leave the room abruptly.",
    "from": 0,
    "to": 6.44
   },
   {
    "text": "As they exit the room, they can sense the bewilderment in the air. The two interviewers are left sitting there in a daze.",
    "from": 8.68,
    "to": 14.88
   },
   {
    "who": "Candidate Thoughts",
    "text": "Maybe this isn't the right place for me.",
    "from": 15.680000000000001,
    "to": 17.880000000000003
   }
  ],
  "choices": [
   {
    "text": "Reveal Final Interview Results",
    "to": "Reveal"
   }
  ]
 },
 "Walk Out White Male": {
  "level": 2,
  "walkOut": true,
  "voice": "Voices/Walk Out.mp3",
  "lines": [
   {
    "text": "The candidate feels uncomfortable. Without saying a word, they decide to stand up, thank the interviewers, and leave the room abruptly.",
    "from": 0,
    "to": 6.44
   },
   {
    "text": "As they exit the room, they can sense the bewilderment in the air. The two interviewers are left sitting there in a daze.",
    "from": 8.68,
    "to": 14.88
   },
   {
    "who": "Candidate Thoughts",
    "text": "Maybe this isn't the right place for me.",
    "from": 15.680000000000001,
    "to": 17.880000000000003
   }
  ],
  "choices": [
   {
    "text": "Continue To Level 3",
    "to": "Level 3 - The Black Male Character"
   }
  ]
 }
}
