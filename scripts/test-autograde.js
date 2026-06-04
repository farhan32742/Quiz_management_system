#!/usr/bin/env node

const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function login(loginId, password, role) {
  const { data } = await axios.post(`${BASE_URL}/api/auth/login`, { loginId, password, role });
  return data.token;
}

async function createExam(token, title) {
  const now = new Date();
  const start = new Date(now.getTime() - 60 * 1000).toISOString();
  const end = new Date(now.getTime() + 10 * 60 * 1000).toISOString();

  const payload = {
    examName: title,
    description: 'Auto-Grading E2E Test',
    durationMinutes: 5,
    totalMarks: 10,
    passingMarks: 5,
    startTime: start,
    endTime: end,
    instructions: 'Answer all questions.',
    classId: 1,
    semesterId: 1,
    batchId: 1,
    sectionId: 1,
    questions: [
      {
        question_text: 'What is the result of 5 x 6?',
        question_type: 'MCQ',
        marks: 2,
        option_a: '28',
        option_b: '30',
        option_c: '32',
        option_d: '26',
        correct_answer: 'B'
      },
      {
        question_text: 'Water boils at 100 degrees Celsius at sea level.',
        question_type: 'TRUE_FALSE',
        marks: 2,
        correct_answer: 'True'
      },
      {
        question_text: 'The chemical symbol for gold is ____.',
        question_type: 'FILL_BLANKS',
        marks: 2,
        correct_answer: 'Au'
      },
      {
        question_text: 'What is the main function of the CPU?',
        question_type: 'SHORT_ANSWER',
        marks: 4
      }
    ]
  };

  const { data } = await axios.post(`${BASE_URL}/api/exams`, payload, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return data.examId;
}

async function getExam(token, examId) {
  const { data } = await axios.get(`${BASE_URL}/api/exams/${examId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return data;
}

async function startExam(token, examId) {
  const { data } = await axios.post(`${BASE_URL}/api/exams/${examId}/start`, {}, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return data.participationId;
}

async function submitAnswer(token, questionId, answer, participationId) {
  await axios.post(`${BASE_URL}/api/exams/submit-answer`, {
    questionId,
    answer,
    participationId
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });
}

async function submitExam(token, examId, participationId) {
  const { data } = await axios.post(`${BASE_URL}/api/exams/${examId}/submit`, { participationId }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return data.result;
}

async function run() {
  const initials = process.env.INITIALS || 'E2E';
  const quizTitleOk = `Auto-Grading Test Quiz - ${initials}`;
  const quizTitleWrong = `Auto-Grading Test Quiz (Wrong) - ${initials}`;

  console.log('Logging in as Teacher...');
  const teacherToken = await login('testteacher', 'teacher123', 'Teacher');

  console.log('Creating exam (correct attempt)...');
  const examIdOk = await createExam(teacherToken, quizTitleOk);
  console.log('Created examId:', examIdOk);

  console.log('Fetching questions...');
  const examOk = await getExam(teacherToken, examIdOk);
  const qMapOk = {};
  for (const q of examOk.questions) qMapOk[q.question_text] = q;

  console.log('Logging in as Student...');
  const studentToken = await login('teststudent', 'student123', 'Student');

  console.log('Starting exam...');
  const participationOk = await startExam(studentToken, examIdOk);

  console.log('Submitting correct answers...');
  await submitAnswer(studentToken, qMapOk['What is the result of 5 x 6?'].id, 'B', participationOk);
  await submitAnswer(studentToken, qMapOk['Water boils at 100 degrees Celsius at sea level.'].id, 'True', participationOk);
  await submitAnswer(studentToken, qMapOk['The chemical symbol for gold is ____.'].id, 'Au', participationOk);
  await submitAnswer(studentToken, qMapOk['What is the main function of the CPU?'].id, 'To process instructions.', participationOk);

  console.log('Submitting exam...');
  const resultOk = await submitExam(studentToken, examIdOk, participationOk);
  console.log('Result (Correct Attempt):');
  console.log(JSON.stringify(resultOk, null, 2));

  const totalOk = resultOk.marks_obtained;
  if (totalOk !== 6) {
    throw new Error(`Expected total 6/10 for correct attempt, got ${totalOk}`);
  }

  const breakdownOk = resultOk.question_results.reduce((acc, q) => {
    acc[q.question_text] = q.marks_obtained;
    return acc;
  }, {});

  if (breakdownOk['What is the result of 5 x 6?'] !== 2
    || breakdownOk['Water boils at 100 degrees Celsius at sea level.'] !== 2
    || breakdownOk['The chemical symbol for gold is ____.'] !== 2
    || breakdownOk['What is the main function of the CPU?'] !== 0) {
    throw new Error('Per-question marks do not match expectation for correct attempt');
  }

  // SECOND ATTEMPT (Incorrect): create another exam to reuse the same student
  console.log('Creating exam (incorrect attempt)...');
  const examIdWrong = await createExam(teacherToken, quizTitleWrong);
  console.log('Created examId:', examIdWrong);
  const examWrong = await getExam(teacherToken, examIdWrong);
  const qMapWrong = {};
  for (const q of examWrong.questions) qMapWrong[q.question_text] = q;

  console.log('Starting exam (incorrect)...');
  const participationWrong = await startExam(studentToken, examIdWrong);

  console.log('Submitting incorrect answers...');
  await submitAnswer(studentToken, qMapWrong['What is the result of 5 x 6?'].id, 'A', participationWrong); // 28
  await submitAnswer(studentToken, qMapWrong['Water boils at 100 degrees Celsius at sea level.'].id, 'False', participationWrong);
  await submitAnswer(studentToken, qMapWrong['The chemical symbol for gold is ____.'].id, 'Ag', participationWrong);
  await submitAnswer(studentToken, qMapWrong['What is the main function of the CPU?'].id, 'Anything', participationWrong);

  console.log('Submitting exam (incorrect)...');
  const resultWrong = await submitExam(studentToken, examIdWrong, participationWrong);
  console.log('Result (Incorrect Attempt):');
  console.log(JSON.stringify(resultWrong, null, 2));

  const totalWrong = resultWrong.marks_obtained;
  if (totalWrong !== 0) {
    throw new Error(`Expected total 0/10 for incorrect attempt, got ${totalWrong}`);
  }

  console.log('\n✅ E2E auto-grading test passed.');
}

run().catch(err => {
  console.error('\n❌ E2E auto-grading test failed:', err.message);
  if (err.response) {
    console.error('Status:', err.response.status);
    console.error('Data:', err.response.data);
  }
  process.exit(1);
});


