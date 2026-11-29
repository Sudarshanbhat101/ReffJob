import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Zap, Users, Shield, Briefcase, Mail, Phone, MapPin } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();
  const [mousePos, setMousePos] = React.useState({ x: 0, y: 0 });
  const [rawMousePos, setRawMousePos] = React.useState({ x: -500, y: -500 });

  React.useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) - 0.5;
      const y = (e.clientY / window.innerHeight) - 0.5;
      setMousePos({ x, y });
      setRawMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // B2B outreach module removed as requested (startup scope: referral workflow only)

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.6 } }
  };

  const sentence = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.2,
        staggerChildren: 0.16
      }
    }
  };

  const wordVariants = {
    hidden: { 
      opacity: 0,
      y: 50,
      filter: 'blur(12px)'
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring',
        damping: 14,
        stiffness: 90
      }
    }
  };

  return (
    <div style={{ background: 'var(--bg-primary)', position: 'relative' }}>
      
      {/* Interactive Cursor Pointer Glow Light */}
      <div 
        className="cursor-glow" 
        style={{ 
          left: `${rawMousePos.x}px`, 
          top: `${rawMousePos.y}px` 
        }}
      />

      {/* World-class Interactive Parallax Background Blobs */}
      <div className="glowing-blob-container">
        <div 
          className="glowing-blob blob-blue blob-float-1" 
          style={{ 
            top: '-15%', 
            left: '-10%',
            transform: `translate(${mousePos.x * 70}px, ${mousePos.y * 70}px)` 
          }}
        />
        <div 
          className="glowing-blob blob-violet blob-float-2" 
          style={{ 
            top: '35%', 
            right: '-15%',
            transform: `translate(${mousePos.x * -90}px, ${mousePos.y * -90}px)` 
          }}
        />
        <div 
          className="glowing-blob blob-indigo" 
          style={{ 
            bottom: '-10%', 
            left: '15%',
            transform: `translate(${mousePos.x * 50}px, ${mousePos.y * 50}px)` 
          }}
        />
      </div>
      
      {/* PAGE 1: HERO SECTION */}
      <section style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center', 
        alignItems: 'center', 
        textAlign: 'center',
        padding: '10rem 2rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: '800px', height: '500px', background: 'radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%)', zIndex: 0 }}></div>
        
        {/* Concentric Parallax Vector Rings */}
        <div 
          style={{ 
            position: 'absolute', 
            width: '750px', 
            height: '750px', 
            top: '15%', 
            left: '50%', 
            marginLeft: '-375px', 
            zIndex: 0, 
            pointerEvents: 'none', 
            opacity: 0.12,
            transform: `translate(${mousePos.x * -25}px, ${mousePos.y * -25}px) rotate(${mousePos.x * 30}deg)`,
            transition: 'transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
            willChange: 'transform'
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="300" cy="300" r="280" stroke="var(--accent)" strokeWidth="1" strokeDasharray="6 6" />
            <circle cx="300" cy="300" r="210" stroke="var(--accent-purple)" strokeWidth="1" />
            <circle cx="300" cy="300" r="140" stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 3" />
          </svg>
        </div>

        {/* Floating Glassmorphic Badges for cursor parallax */}
        <div 
          className="floating-badge badge-glow-green badge-float" 
          style={{ 
            top: '22%', 
            left: '12%', 
            transform: `translate(${mousePos.x * -60}px, ${mousePos.y * -60}px)` 
          }}
        >
          <span /> Google Referral Accepted
        </div>
        <div 
          className="floating-badge badge-glow-blue badge-float" 
          style={{ 
            bottom: '26%', 
            right: '11%', 
            transform: `translate(${mousePos.x * 45}px, ${mousePos.y * 45}px)`,
            animationDelay: '1.5s'
          }}
        >
          <span /> Verified Alumni at Meta
        </div>
        <div 
          className="floating-badge badge-glow-purple badge-float" 
          style={{ 
            top: '55%', 
            left: '6%', 
            transform: `translate(${mousePos.x * -35}px, ${mousePos.y * 35}px)`,
            animationDelay: '3s'
          }}
        >
          <span /> 98% Referral Response
        </div>

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={{ color: 'var(--accent-purple)', fontWeight: '700', letterSpacing: '0.2em', textTransform: 'uppercase', fontSize: '0.95rem', marginBottom: '1.5rem' }}
          >
            ✦ Referral Based Hiring, Built for the Future
          </motion.p>
          
          <motion.h1 
            variants={sentence}
            initial="hidden"
            animate="visible"
            style={{ fontSize: 'clamp(3.5rem, 8vw, 6.5rem)', lineHeight: '1.05', marginBottom: '2rem', letterSpacing: '-0.04em' }}
          >
            <motion.span variants={wordVariants} style={{ display: 'inline-block', marginRight: '1.2rem' }}>Get</motion.span>
            <motion.span variants={wordVariants} style={{ display: 'inline-block' }}>Referred.</motion.span>
            <br /> 
            <motion.span variants={wordVariants} className="orange-text" style={{ display: 'inline-block', marginRight: '1.2rem' }}>Get</motion.span>
            <motion.span variants={wordVariants} className="orange-text" style={{ display: 'inline-block' }}>Hired.</motion.span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: '700px', margin: '0 auto 3.5rem', lineHeight: '1.6', fontWeight: '500' }}
          >
            ReffJob helps talented people get discovered through trusted professional referrals.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2.5rem' }}
          >
             <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ display: 'flex', marginLeft: '1rem' }}>
                   {[1,2,3,4].map(i => (
                     <div key={i} style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--bg-primary)', marginLeft: '-15px', background: `url(https://i.pravatar.cc/100?img=${i+10})`, backgroundSize: 'cover', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}></div>
                   ))}
                </div>
                <p style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-secondary)' }}><span style={{ color: 'var(--accent)' }}>1 Lakh+</span> Students referred globally</p>
             </div>
             
              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                 <button className="btn-blue" onClick={() => navigate('/login')}>Student Login <ArrowRight size={18} /></button>
                 <button className="btn-outline-purple" onClick={() => navigate('/login')}>Alumni Login</button>
              </div>
          </motion.div>
        </div>
      </section>

      {/* PAGE 2: WHY REFFJOB? / IMPACT */}
      <section className="section-padding" style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
             <div className="glass-card" style={{ gridColumn: 'span 1' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                   <div style={{ color: 'var(--accent)' }}><Zap size={32} /></div>
                   <h2 style={{ fontSize: '2.5rem' }}>100x</h2>
                </div>
                <h3 style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>Faster Response Rate</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Get a response within 3-4 working days directly from the hiring team's peers.</p>
             </div>
             
             <div className="glass-card" style={{ gridColumn: 'span 1' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                   <div style={{ color: '#ffb800' }}><Users size={32} /></div>
                   <h2 style={{ fontSize: '2.5rem' }}>50k+</h2>
                </div>
                <h3 style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>Active Alumni</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Connect with verified alumni from Google, Amazon, Microsoft, and more.</p>
             </div>

             <div className="glass-card" style={{ gridColumn: 'span 2', display: 'flex', gap: '3rem', alignItems: 'center', background: '#ffffff' }}>
                <div style={{ flex: 1 }}>
                   <h2 style={{ fontSize: '2.8rem', marginBottom: '1.5rem', lineHeight: '1.1' }}>UNLOCK <span className="orange-text">YOUR</span></h2>
                   <h2 style={{ fontSize: '2.8rem', marginBottom: '2rem', lineHeight: '1.1' }}>FIRST JOB AND INTERNSHIP WITH US!</h2>
                   <button onClick={() => document.getElementById('college-form-section')?.scrollIntoView({ behavior: 'smooth' })} style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontWeight: '700', fontSize: '1.1rem', color: 'var(--accent-purple)' }}>
                     Get in touch <div style={{ background: 'var(--accent-purple)', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowRight size={18} color="white" /></div>
                   </button>
                </div>
                <div style={{ flex: 1, background: 'rgba(124, 58, 237, 0.03)', height: '100%', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(124, 58, 237, 0.15)', padding: '3rem 2rem' }}>
                   <div style={{ textAlign: 'center' }}>
                      <p style={{ color: 'var(--accent-purple)', marginBottom: '1rem', letterSpacing: '0.05em', fontWeight: '700', fontSize: '0.85rem' }}>VERIFIED OPPORTUNITIES</p>
                      <h4 style={{ fontSize: '1.6rem', color: 'var(--text-primary)', lineHeight: '1.3' }}>Direct Alumni <br /> Connections</h4>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* PAGE 3: COMPANIES HOVERING */}
      <section className="section-padding">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '6rem' }}>
             <p style={{ color: 'var(--accent)', fontWeight: '700', letterSpacing: '0.1em', marginBottom: '1rem' }}>IMPACT</p>
             <h2 style={{ fontSize: '3.5rem' }}>How We Are Doing It Faster And Better <br /> Than Others!</h2>
          </div>
          
          <div className="marquee">
            <div className="marquee-content">
              {['Amazon', 'Google', 'Microsoft', 'Walmart', 'TCS', 'Meta', 'Netflix', 'Adobe', 'Apple', 'Tesla'].map(company => (
                <div key={company} style={{ fontSize: '2.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.15)', transition: 'color 0.3s' }} className="company-logo">
                  {company}
                </div>
              ))}
            </div>
            {/* Duplicate for infinite effect */}
            <div className="marquee-content" aria-hidden="true">
              {['Amazon', 'Google', 'Microsoft', 'Walmart', 'TCS', 'Meta', 'Netflix', 'Adobe', 'Apple', 'Tesla'].map(company => (
                <div key={company + '-dup'} style={{ fontSize: '2.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.15)' }}>
                  {company}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PAGE 4: HOW IT WORKS (3D FLOW) */}
      <section className="section-padding" style={{ background: 'var(--bg-primary)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '8rem' }}>
             <p style={{ border: '1px solid var(--accent)', display: 'inline-block', padding: '0.4rem 1.5rem', borderRadius: '50px', color: 'var(--accent)', fontSize: '0.9rem', marginBottom: '2rem' }}>FLOW</p>
             <h2 style={{ fontSize: '3.5rem' }}>Simple Path To Your Dream Career</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2rem', position: 'relative' }}>
             {/* Connecting line */}
             <div style={{ position: 'absolute', top: '30%', left: '10%', right: '10%', height: '2px', borderTop: '2px dashed rgba(255,255,255,0.05)', zIndex: 0 }}></div>
             
             {[
               { num: '01', title: 'Signup', desc: 'Create your professional profile on ReffJob.' },
               { num: '02', title: 'Search', desc: 'Find companies and available alumni referrers.' },
               { num: '03', title: 'Request', desc: 'Send a referral request with your Job ID and Resume.' },
               { num: '04', title: 'Get Placed', desc: 'Interview and secure your dream job role.' }
             ].map((step, i) => (
               <motion.div 
                key={i}
                whileHover={{ scale: 1.05, translateZ: 50 }}
                style={{ background: 'var(--bg-card)', padding: '3rem 2rem', borderRadius: '24px', textAlign: 'center', border: '1px solid var(--border)', position: 'relative', zIndex: 1, perspective: '1000px' }}
               >
                  <div style={{ width: '60px', height: '60px', background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: '800', margin: '0 auto 2rem', boxShadow: '0 0 20px var(--accent-glow)' }}>
                     {step.num}
                  </div>
                  <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>{step.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{step.desc}</p>
               </motion.div>
             ))}
          </div>
        </div>
      </section>

      {/* PAGE 5: TESTIMONIALS & COMPARISON */}
      <section className="section-padding">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '6rem' }}>
             <p style={{ color: 'var(--accent-purple)', fontWeight: '700', letterSpacing: '0.1em', marginBottom: '1rem' }}>HEAR FROM OUR COMMUNITY</p>
             <h2 style={{ fontSize: '3.5rem' }}>Connecting Bright Minds With <br /> Top-Tier Professional Referrals.</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem', marginBottom: '8rem' }}>
             {[
               { name: 'Parth Gupta', role: 'Frontend Developer', text: 'ReffJob changed my life! I got a direct referral for Google within 2 days.', img: 'https://i.pravatar.cc/100?img=33' },
               { name: 'Mohd Siraj', role: 'Web Developer', text: 'The alumni here are extremely supportive. They even guided me on how to improve my resume.', img: 'https://i.pravatar.cc/100?img=12' },
               { name: 'Arjun Mehta', role: 'Alumni @ Meta', text: 'As an alumni, it\'s great to help talented students find their way into top companies.', img: 'https://i.pravatar.cc/100?img=5' }
             ].map((test, i) => (
               <div key={i} className="glass-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem', marginBottom: '2rem' }}>
                     <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: `url(${test.img})`, backgroundSize: 'cover' }}></div>
                     <div>
                        <h4 style={{ fontSize: '1.1rem' }}>{test.name}</h4>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{test.role}</p>
                     </div>
                  </div>
                  <div style={{ display: 'flex', color: '#ffb800', marginBottom: '1.5rem' }}>
                     {[1,2,3,4,5].map(s => <Zap key={s} size={14} fill="#ffb800" />)}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>"{test.text}"</p>
               </div>
             ))}
          </div>

          {/* Comparison Part */}
          <div style={{ maxWidth: '900px', margin: '0 auto' }}>
             <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '4rem' }}>Why ReffJob over <span className="orange-text">Traditional</span> methods?</h2>
             <div className="glass-card" style={{ padding: '0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                   <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                         <th style={{ padding: '2rem', textAlign: 'left', color: 'var(--text-secondary)' }}>Feature</th>
                         <th style={{ padding: '2rem', textAlign: 'center', background: 'rgba(255, 92, 40, 0.05)', color: 'var(--accent)' }}>ReffJob</th>
                         <th style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Cold Messaging / Emails</th>
                      </tr>
                   </thead>
                   <tbody>
                      {[
                        { f: 'Response Rate', r: '95% (Guaranteed)', c: '1-5% (Random)' },
                        { f: 'Response Time', r: '3-4 Working Days', c: 'Weeks or Never' },
                        { f: 'Trust Level', r: 'Verified Alumni', c: 'Unknown Identity' },
                        { f: 'Communication', r: 'Direct Dashboard', c: 'Spam Folders' }
                      ].map((row, i) => (
                        <tr key={i} style={{ borderBottom: i === 3 ? 'none' : '1px solid var(--border)' }}>
                           <td style={{ padding: '2rem', fontWeight: '600' }}>{row.f}</td>
                           <td style={{ padding: '2rem', textAlign: 'center', fontWeight: '700' }}><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Check size={18} color="var(--accent)" /> {row.r}</div></td>
                           <td style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>{row.c}</td>
                        </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        </div>
      </section>

      {/* PAGE 6: FAQ */}
      <section className="section-padding" style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6rem', alignItems: 'center' }}>
             <div>
                <p style={{ color: 'var(--accent)', fontWeight: '700', marginBottom: '1.5rem' }}>FAQ</p>
                <h2 style={{ fontSize: '3rem', marginBottom: '2.5rem' }}>Got Questions? We Have Answers.</h2>
                <button className="btn-orange">View All FAQ's</button>
             </div>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {[
                  { q: 'Is ReffJob free for students?', a: 'Yes, searching and connecting with available alumni is completely free.' },
                  { q: 'How long does a referral take?', a: 'Typically, alumni respond within 4 working days through our direct channel.' },
                  { q: 'Can I trust the alumni here?', a: 'Absolutely. Every alumni is verified through their official corporate email address.' },
                  { q: 'What if I don\'t get a referral?', a: 'Our alumni often provide feedback on how to improve your profile so you can try again.' }
                ].map((faq, i) => (
                  <div key={i} className="glass-card" style={{ padding: '2rem' }}>
                     <h4 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between' }}>
                        {faq.q} <span style={{ color: 'var(--accent)' }}>+</span>
                     </h4>
                     <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{faq.a}</p>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </section>

      {/* Outreach section removed */}

      {/* PAGE 7: FOOTER / CONTACT */}
      <footer style={{ padding: '8rem 0 4rem', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '4rem', marginBottom: '6rem' }}>
             <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '2rem' }}>
                   <div style={{ width: '40px', height: '40px', background: 'var(--accent)', borderRadius: '8px' }}></div>
                   <span style={{ fontSize: '1.8rem', fontWeight: '800' }}>ReffJob</span>
                </div>
                <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', lineHeight: '1.6', marginBottom: '2.5rem' }}>
                  The world's first alumni-based referral hiring system designed to bridge the gap between talent and top companies.
                </p>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                   {[1,2,3,4].map(i => <div key={i} style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.03)', borderRadius: '50%', border: '1px solid var(--border)' }}></div>)}
                </div>
             </div>

             <div>
                <h4 style={{ fontSize: '1.2rem', marginBottom: '2.5rem' }}>Contact Info</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', color: 'var(--text-secondary)' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <Mail size={18} color="var(--accent)" />
                      <span>reffjob.sudharshan@gmail.com</span>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <Phone size={18} color="var(--accent)" />
                      <span>+91 9380158391</span>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <MapPin size={18} color="var(--accent)" />
                      <span>BTM layout, Bangalore</span>
                   </div>
                </div>
             </div>

             <div>
                <h4 style={{ fontSize: '1.2rem', marginBottom: '2.5rem' }}>Quick Links</h4>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-secondary)' }}>
                   <li>About Us</li>
                   <li>Companies</li>
                   <li>Privacy Policy</li>
                   <li>Terms of Service</li>
                </ul>
             </div>
          </div>
          
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '4rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
             <p>&copy; 2026 ReffJob Technologies. All rights reserved.</p>
             <p>Built for the billion-dollar dreamers.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
