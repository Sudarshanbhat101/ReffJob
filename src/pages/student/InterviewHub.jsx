import React, { useState } from 'react';
import StudentInterview from './StudentInterview';
import InterviewPro from './InterviewPro';

export default function InterviewHub(props) {
  const [pro, setPro] = useState(false);
  return (
    <>
      <div style={{ display: 'flex', gap: '1rem', padding: '1rem' }}>
        <button type="button" className={pro ? 'btn-outline-purple' : 'btn-blue'} onClick={() => setPro(false)}>Standard Interview</button>
        <button type="button" className={pro ? 'btn-blue' : 'btn-outline-purple'} onClick={() => setPro(true)}>Pro Interview</button>
      </div>
      {pro ? <InterviewPro /> : <StudentInterview {...props} />}
    </>
  );
}