import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './auth.css';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
const LoginSignupPage = () => {
    const [currentForm, setCurrentForm] = useState('signIn');
    const navigate = useNavigate();
    const { loginWithToken } = useAuth();
    

    const [otpLoginStep, setOtpLoginStep] = useState('send');
    const otpLoginInputsRef = useRef([]);
    const forgotOtpInputsRef = useRef([]);

    // --- State for Signup Verification ---
    const [isEmailVerified, setIsEmailVerified] = useState(false);
    const [signupOtpSent, setSignupOtpSent] = useState(false);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const signupOtpInputsRef = useRef([]);
    const signupEmailInputRef = useRef(null);

    // Inline message states (errors/info per form)
    const [signInError, setSignInError] = useState('');
    const [signUpError, setSignUpError] = useState('');
    const [signUpInfo, setSignUpInfo] = useState('');
    const [otpLoginError, setOtpLoginError] = useState('');
    const [otpLoginInfo, setOtpLoginInfo] = useState('');

    // --- Dynamic Logic ---

    // Generalized function to handle OTP input focus (auto-advance/backspace)
    const setupOtpInputLogic = useCallback((inputsRef) => {
        const inputs = inputsRef.current;
        inputs.forEach((input, index) => {
            input.oninput = () => {
                const value = input.value;
                if (value.length > 1) {
                    input.value = value.charAt(0);
                }
                if (input.value.length === 1 && index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }
            };
            input.onkeydown = (e) => {
                if (e.key === 'Backspace' && input.value.length === 0 && index > 0) {
                    inputs[index - 1].focus();
                }
            };
        });
    }, []);

    // Apply OTP logic when forms change
    useEffect(() => {
        setupOtpInputLogic(otpLoginInputsRef);
        setupOtpInputLogic(signupOtpInputsRef);
        setupOtpInputLogic(forgotOtpInputsRef);
    }, [currentForm, otpLoginStep, setupOtpInputLogic]);
    
    // Reset state when switching forms
    useEffect(() => {
        if (currentForm !== 'otpLogin') {
            setOtpLoginStep('send');
            setOtpLoginError('');
            setOtpLoginInfo('');
        }
        if (currentForm !== 'signUp') {
            setIsEmailVerified(false);
            setSignUpError('');
            setSignUpInfo('');
        }
    }, [currentForm]);

    // --- Form Handlers ---

    const handleFormSwitch = (formName) => {
        // Reset state when leaving signup form to signIn
        if (currentForm === 'signUp' && formName === 'signIn') {
            setIsEmailVerified(false);
            if (signupEmailInputRef.current) signupEmailInputRef.current.disabled = false;
        }
        setCurrentForm(formName);
    };

    const handleSignInSubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('signin-email').value.trim();
        const password = document.getElementById('signin-password').value;
        if (!email || !password) { setSignInError('Please enter email and password.'); return; }
        try {
            const { token } = await api.login({ email, password });
            loginWithToken(token);
            setSignInError('');
            navigate('/dashboard');
        } catch (err) {
            setSignInError(err.message || 'Login failed');
        }
    };

    const handleOtpLoginAction = () => {
        const emailOrPhone = document.getElementById('otp-email-phone').value.trim();
        
        if (otpLoginStep === 'send') {
            if (!emailOrPhone) { setOtpLoginError('Please enter your email or phone number.'); return; }
            setOtpLoginError('');
            setOtpLoginStep('verify');
            setOtpLoginInfo('Code sent! Check your inbox or phone.');
            setTimeout(() => otpLoginInputsRef.current[0].focus(), 0);
        } else {
            const code = otpLoginInputsRef.current.map(input => input.value).join('');
            if (code.length !== 6) { setOtpLoginError('Please enter the full 6-digit code.'); return; }
            setOtpLoginError('');
            setOtpLoginInfo('Verification successful.');
        }
    };
    
    const handleSendEmailOtp = async () => {
        const email = signupEmailInputRef.current.value.trim();
        if (!email || !/@/.test(email)) { setSignUpError('Please enter a valid email address.'); return; }
        try {
            setIsSendingOtp(true);
            await api.sendOtp(email);
            setSignupOtpSent(true);
            setSignUpError('');
            setSignUpInfo('Code sent! Check your inbox.');
            setTimeout(() => signupOtpInputsRef.current[0]?.focus(), 0);
        } catch (err) {
            setSignUpError(err.message || 'Could not send OTP');
        } finally {
            // Light rate-limit UX: briefly disable resend
            setTimeout(() => setIsSendingOtp(false), 5000);
        }
    };

    const handleVerifyEmailOtp = async () => {
        const code = signupOtpInputsRef.current.map(input => input.value).join('');
        if (code.length !== 6) { setSignUpError('Please enter the full 6-digit code.'); return; }
        try {
            const email = signupEmailInputRef.current.value.trim();
            await api.verifyOtp({ email, otp: code });
            setIsEmailVerified(true);
            if (signupEmailInputRef.current) signupEmailInputRef.current.disabled = true; // Lock email input
            setSignUpError('');
            setSignUpInfo('Email verified successfully! Please set your password to complete registration.');
        } catch (err) {
            setSignUpError(err.message || 'Invalid OTP');
        }
    };

    const handleSignUpSubmit = async (e) => {
        e.preventDefault();
        if (!isEmailVerified) { setSignUpError('Please verify your email address before submitting the form.'); return; }

        const name = document.getElementById('signup-name').value.trim();
        const phone = document.getElementById('signup-mobile').value.trim();
        const email = signupEmailInputRef.current?.value.trim();
        const pass = document.getElementById('signup-password').value;
        const confirmPass = document.getElementById('signup-confirm-password').value;
        if (!name) { setSignUpError('Please enter your full name.'); return; }
        if (pass.length < 6 || pass !== confirmPass) { setSignUpError('Passwords must match and be at least 6 characters long.'); return; }
        try {
            const { token } = await api.register({ name, email, password: pass, phone });
            loginWithToken(token);
            setSignUpError('');
            navigate('/dashboard');
        } catch (err) {
            setSignUpError(err.message || 'Registration failed');
        }
    };

    // --- Helper Render Functions ---

    const renderOtpInputs = (ref) => (
        <div className="otp-input-group">
            {Array.from({ length: 6 }).map((_, index) => (
                <input
                    key={index}
                    type="text"
                    maxLength="1"
                    className="otp-input"
                    ref={el => (ref.current[index] = el)}
                />
            ))}
        </div>
    );
    
    return (
        <div className="app-container">

            {/* Main Content: 2-Part Screen Division */}
            <main className="main-content">
                
                {/* Left Half: Branding and Logo */}
                <div className="branding-half">
                    <div className="stonks-logo-graphic">
                        <div className="stonks-logo-text">STONKS</div>
                    </div>
                    <h1>Your Financial Journey Starts Here.</h1>
                    <p>Manage, trade, and grow your investments with confidence.</p>
                </div>

                {/* Right Half: Forms (Sign In, Sign Up, OTP) */}
                <div className="form-half">
                    <div className="form-container">
                        
                        {/* 1. Sign-In Form (Default) */}
                        <form id="signInForm" onSubmit={handleSignInSubmit} className={currentForm === 'signIn' ? 'form-group-space' : 'hidden'}>
                            <h2 className="form-title">Welcome Back!</h2>
                            {signInError && <div className="message message-error">{signInError}</div>}
                            
                            <div>
                                <label htmlFor="signin-email">Email / Username</label>
                                <input type="text" id="signin-email" className="compact-input" placeholder="your@email.com" />
                            </div>
                            
                            <div>
                                <label htmlFor="signin-password">Password</label>
                                <input type="password" id="signin-password" className="compact-input" placeholder="••••••••" />
                                <a href="#" onClick={() => setCurrentForm('forgot')} className="link" style={{ float: 'right', fontSize: '0.875rem', marginTop: '0.5rem' }}>Forgot Password?</a>
                            </div>
                            
                            <button type="submit" className="btn btn-primary" style={{ marginTop: '2rem' }}>Sign In</button>
                            
                            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                                <a href="#" onClick={() => handleFormSwitch('otpLogin')} className="link" style={{ display: 'block', fontSize: '0.875rem' }}>Login with OTP</a>
                                <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>Don't have an account? <a href="#" onClick={() => handleFormSwitch('signUp')} className="link" style={{ fontWeight: 500 }}>Sign Up</a></p>
                            </div>
                        </form>

                        {/* 2. Sign-Up Form (Dynamic Flow) */}
                        <form id="signUpForm" onSubmit={handleSignUpSubmit} className={currentForm === 'signUp' ? 'form-group-space' : 'hidden'}>
                            <h2 className="form-title">Join STONKS Today!</h2>
                            {signUpError && <div className="message message-error">{signUpError}</div>}
                            {signUpInfo && <div className="message message-info">{signUpInfo}</div>}
                            
                            {/* Basic Fields */}
                            <div>
                                <label htmlFor="signup-name">Full Name</label>
                                <input type="text" id="signup-name" className="compact-input" placeholder="John Doe" />
                            </div>
                            
                            <div>
                                <label htmlFor="signup-mobile">Mobile Number</label>
                                <input type="tel" id="signup-mobile" className="compact-input" placeholder="+1234567890" />
                            </div>

                            {/* Email Input & Verification Step */}
                            <div id="email-verification-group" className={isEmailVerified ? 'hidden' : ''}>
                                <label htmlFor="signup-email">Email Address</label>
                                <div className="verification-group">
                                    <input type="email" id="signup-email" className="compact-input" ref={signupEmailInputRef} style={{ flexGrow: 1 }} placeholder="john.doe@example.com" />
                                    <button type="button" onClick={handleSendEmailOtp} className="btn btn-primary" disabled={isSendingOtp} style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.875rem' }}>{signupOtpSent ? (isSendingOtp ? 'Sending…' : 'Resend Code') : (isSendingOtp ? 'Sending…' : 'Verify')}</button>
                                </div>
                            </div>
                            
                            {/* Email OTP Input Boxes */}
                            <div id="signupOtpContainer" className={signupOtpSent && !isEmailVerified ? 'otp-container form-group-space' : 'hidden'}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Enter 6-Digit Code</label>
                                    <button type="button" onClick={handleSendEmailOtp} className="link" style={{ fontSize: '0.75rem', padding: 0 }}>Resend Code</button>
                                </div>
                                {renderOtpInputs(signupOtpInputsRef)}
                                <button type="button" onClick={handleVerifyEmailOtp} className="btn btn-success" style={{ padding: '0.5rem', fontSize: '0.875rem', marginTop: '0.5rem' }}>Verify Code</button>
                            </div>

                            {/* Verification Badge */}
                            <div className={isEmailVerified ? 'email-verified-badge' : 'hidden'} style={{ marginTop: '0.5rem' }}>✓ EMAIL VERIFIED</div>


                            {/* Password Fields (Shown only after verification) */}
                            <div id="passwordFields" className={isEmailVerified ? 'form-group-space' : 'hidden'}>
                                <div>
                                    <label htmlFor="signup-password">Password</label>
                                    <input type="password" id="signup-password" className="compact-input" placeholder="••••••••" />
                                </div>
                                
                                <div>
                                    <label htmlFor="signup-confirm-password">Confirm Password</label>
                                    <input type="password" id="signup-confirm-password" className="compact-input" placeholder="••••••••" />
                                </div>
                            </div>
                            
                            {/* Final Submit Button */}
                            <button type="submit" id="signupSubmitBtn" className={`btn ${isEmailVerified ? 'btn-primary' : ''}`} disabled={!isEmailVerified} style={{ marginTop: '2rem' }}>Sign Up</button>
                            
                            <p style={{ textAlign: 'center', fontSize: '0.875rem' }}>Already have an account? <a href="#" onClick={() => handleFormSwitch('signIn')} className="link" style={{ fontWeight: 500 }}>Sign In</a></p>
                        </form>

                        {/* 3. OTP Login Form */}
                        <form id="otpForm" className={currentForm === 'otpLogin' ? 'form-group-space' : 'hidden'}>
                            <h2 className="form-title">Login with Code</h2>
                            {otpLoginError && <div className="message message-error">{otpLoginError}</div>}
                            {otpLoginInfo && <div className="message message-info">{otpLoginInfo}</div>}
                            
                            <div>
                                <label htmlFor="otp-email-phone">Email or Phone Number</label>
                                <input type="text" id="otp-email-phone" className="compact-input" placeholder="your@email.com or +1234567890" />
                            </div>
                            
                            {/* OTP Input Boxes */}
                            <div id="otpInputContainer" className={otpLoginStep === 'verify' ? 'otp-container form-group-space' : 'hidden'}>
                                <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Enter 6-Digit Code</label>
                                {renderOtpInputs(otpLoginInputsRef)}
                                <p style={{ fontSize: '0.75rem', textAlign: 'center', color: '#6b7280' }}>Code sent! Check your inbox or phone.</p>
                            </div>
                            
                            {/* Action Button: Changes from Send Code to Verify Code */}
                            <button type="button" onClick={handleOtpLoginAction} className={`btn ${otpLoginStep === 'send' ? 'btn-primary' : 'btn-success'}`} style={{ marginTop: '2rem' }}>
                                {otpLoginStep === 'send' ? 'Send Code' : 'Verify Code'}
                            </button>
                            
                            <p style={{ textAlign: 'center', fontSize: '0.875rem', marginTop: '1rem' }}>
                                <a href="#" onClick={() => handleFormSwitch('signIn')} className="link" style={{ fontWeight: 500 }}>Back to Sign In</a>
                            </p>
                        </form>

                                                {/* 4. Forgot Password Form */}
                                                <ForgotPasswordForm
                                                    visible={currentForm === 'forgot'}
                                                    onBack={() => setCurrentForm('signIn')}
                                                    otpInputsRef={forgotOtpInputsRef}
                                                />

                    </div>
                </div>
            </main>
        </div>
    );
};

export default LoginSignupPage;

// --- Forgot Password Component ---
function ForgotPasswordForm({ visible, onBack, otpInputsRef }) {
    const [step, setStep] = useState('send'); // send -> verify -> reset
    const [email, setEmail] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        if (!visible) {
            setStep('send'); setEmail(''); setError(''); setInfo(''); setOtpCode('');
        }
    }, [visible]);

    const sendCode = async () => {
        if (!email || !/@/.test(email)) { setError('Please enter a valid email.'); return; }
        try {
            setIsSending(true);
            await api.sendOtp(email);
            setError('');
            setInfo('Code sent! Check your inbox.');
            setStep('verify');
            setTimeout(() => otpInputsRef.current[0]?.focus(), 0);
        } catch (e) {
            setError(e.message || 'Could not send code');
        } finally {
            setTimeout(() => setIsSending(false), 4000);
        }
    };

    const verifyCode = async () => {
        const code = otpInputsRef.current.map(i => i?.value || '').join('');
        if (code.length !== 6) { setError('Please enter the full 6-digit code.'); return; }
        try {
            await api.verifyOtp({ email, otp: code });
            setError(''); setInfo('Email verified. Please set a new password.');
            setOtpCode(code);
            setStep('reset');
        } catch (e) {
            setError(e.message || 'Invalid code');
        }
    };

    const doReset = async (e) => {
        e.preventDefault();
        const pass = (document.getElementById('fp-pass') || {}).value || '';
        const confirm = (document.getElementById('fp-confirm') || {}).value || '';
        if (pass.length < 6 || pass !== confirm) { setError('Passwords must match and be at least 6 characters.'); return; }
        try {
            await api.resetPassword({ email, otp: otpCode, password: pass });
            setError(''); setInfo('Password updated. You can sign in now.');
            setTimeout(() => onBack(), 1200);
        } catch (e) {
            setError(e.message || 'Failed to reset password');
        }
    };

    return (
        <form id="forgotForm" className={visible ? 'form-group-space' : 'hidden'}>
            <h2 className="form-title">Reset your password</h2>
            {error && <div className="message message-error">{error}</div>}
            {info && <div className="message message-info">{info}</div>}

            {/* Step 1: Email */}
            <div className={step === 'send' ? '' : 'hidden'}>
                <label htmlFor="fp-email">Email Address</label>
                <input id="fp-email" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} className="compact-input" placeholder="you@example.com" />
                <button type="button" onClick={sendCode} disabled={isSending} className="btn btn-primary" style={{ marginTop: '1rem' }}>{isSending ? 'Sending…' : 'Send Code'}</button>
            </div>

            {/* Step 2: Verify */}
            <div className={step === 'verify' ? 'otp-container form-group-space' : 'hidden'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Enter 6-Digit Code</label>
                    <button type="button" onClick={sendCode} className="link" style={{ fontSize: '0.75rem', padding: 0 }}>Resend Code</button>
                </div>
                <div className="otp-input-group">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <input key={index} type="text" maxLength="1" className="otp-input" ref={el => (otpInputsRef.current[index] = el)} />
                    ))}
                </div>
                <button type="button" onClick={verifyCode} className="btn btn-success" style={{ marginTop: '0.5rem' }}>Verify Code</button>
            </div>

            {/* Step 3: Reset */}
            <div className={step === 'reset' ? 'form-group-space' : 'hidden'}>
                <div>
                    <label htmlFor="fp-pass">New Password</label>
                    <input id="fp-pass" type="password" className="compact-input" placeholder="••••••••" />
                </div>
                <div>
                    <label htmlFor="fp-confirm">Confirm New Password</label>
                    <input id="fp-confirm" type="password" className="compact-input" placeholder="••••••••" />
                </div>
                <button type="submit" onClick={doReset} className="btn btn-primary" style={{ marginTop: '0.5rem' }}>Update Password</button>
            </div>

            <p style={{ textAlign: 'center', fontSize: '0.875rem', marginTop: '1rem' }}>
                <a href="#" onClick={onBack} className="link" style={{ fontWeight: 500 }}>Back to Sign In</a>
            </p>
        </form>
    );
}