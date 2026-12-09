import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [devTokenNotice, setDevTokenNotice] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{
        success: boolean;
        data: { message: string; devResetToken?: string };
      }>('/auth/forgot-password', { email });
      showToast(res.data.data.message, 'success');
      if (res.data.data.devResetToken) {
        setDevTokenNotice(res.data.data.devResetToken);
        setToken(res.data.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to request reset token'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; data: { message: string } }>(
        '/auth/reset-password',
        { token, password: newPassword }
      );
      showToast(res.data.data.message, 'success');
      navigate('/login');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to reset password'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner">
                <h2>Reset Password</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="login_part section_padding">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6 col-md-6">
              <div className="login_part_text text-center">
                <div className="login_part_text_iner">
                  <h2>Remembered Your Password?</h2>
                  <p>
                    Return to the sign-in screen to log into your PillowWorld customer account.
                  </p>
                  <Link to="/login" className="btn_3">
                    Back to Login
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-lg-6 col-md-6">
              <div className="login_part_form">
                <div className="login_part_form_iner">
                  <h3>
                    {step === 'request' ? (
                      <>
                        Forgot Password? <br />
                        Request a Reset Token
                      </>
                    ) : (
                      <>
                        Set New Password <br />
                        Verify Reset Token
                      </>
                    )}
                  </h3>

                  {devTokenNotice && (
                    <div className="mb-4 p-3 rounded-lg bg-[#F4EDF2] border border-[#B08EAD] text-xs text-[#4B3049] break-all">
                      <strong>Development Reset Token:</strong> {devTokenNotice}
                    </div>
                  )}

                  {step === 'request' ? (
                    <form className="row contact_form" onSubmit={handleRequest}>
                      <div className="col-md-12 form-group p_star">
                        <input
                          type="email"
                          className="form-control"
                          placeholder="Enter your account email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-12 form-group">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn_3 cursor-pointer"
                        >
                          {submitting ? 'Generating...' : 'Send Reset Instructions'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep('reset')}
                          className="lost_pass bg-transparent border-0 cursor-pointer"
                        >
                          Already have a token?
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form className="row contact_form" onSubmit={handleReset}>
                      <div className="col-md-12 form-group p_star">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Reset Token"
                          value={token}
                          onChange={(e) => setToken(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-12 form-group p_star">
                        <input
                          type="password"
                          className="form-control"
                          placeholder="New Password (min 8 chars, letters + numbers)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-12 form-group">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn_3 cursor-pointer"
                        >
                          {submitting ? 'Updating...' : 'Reset Password'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
