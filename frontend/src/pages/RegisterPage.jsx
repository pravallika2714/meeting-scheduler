import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { HiMail, HiLockClosed, HiUser, HiCalendar, HiEye, HiEyeOff } from 'react-icons/hi';
import './AuthPages.css';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const formik = useFormik({
    initialValues: { name: '', email: '', password: '', confirmPassword: '' },
    validationSchema: Yup.object({
      name: Yup.string().min(2, 'Min 2 characters').required('Name is required'),
      email: Yup.string().email('Invalid email').required('Email is required'),
      password: Yup.string().min(6, 'Min 6 characters').required('Password is required'),
      confirmPassword: Yup.string()
        .oneOf([Yup.ref('password')], 'Passwords do not match')
        .required('Confirm your password'),
    }),
    onSubmit: async (values, { setSubmitting }) => {
      try {
        await register({ name: values.name, email: values.email, password: values.password });
        toast.success('Account created successfully! 🎉');
        navigate('/dashboard');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Registration failed');
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-brand">
          <div className="auth-logo">
            <HiCalendar />
          </div>
          <h1>MeetSync</h1>
          <p>Smart Meeting Scheduler</p>
        </div>

        <div className="auth-card">
          <h2>Create your account</h2>
          <p className="auth-subtitle">Start scheduling meetings in minutes</p>

          <form onSubmit={formik.handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="name">Full Name</label>
              <div className="input-wrapper">
                <HiUser className="input-icon" />
                <input
                  id="name"
                  type="text"
                  className={`form-control input-with-icon ${formik.touched.name && formik.errors.name ? 'is-invalid' : ''}`}
                  placeholder=""
                  {...formik.getFieldProps('name')}
                />
              </div>
              {formik.touched.name && formik.errors.name && (
                <div className="form-error">⚠ {formik.errors.name}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email Address</label>
              <div className="input-wrapper">
                <HiMail className="input-icon" />
                <input
                  id="reg-email"
                  type="email"
                  className={`form-control input-with-icon ${formik.touched.email && formik.errors.email ? 'is-invalid' : ''}`}
                  placeholder=""
                  {...formik.getFieldProps('email')}
                />
              </div>
              {formik.touched.email && formik.errors.email && (
                <div className="form-error">⚠ {formik.errors.email}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password</label>
              <div className="input-wrapper">
                <HiLockClosed className="input-icon" />
                <input
                  id="reg-password"
                  type={showPwd ? 'text' : 'password'}
                  className={`form-control input-with-icon input-with-suffix ${formik.touched.password && formik.errors.password ? 'is-invalid' : ''}`}
                  placeholder=""
                  {...formik.getFieldProps('password')}
                />
                <button type="button" className="input-suffix" onClick={() => setShowPwd(!showPwd)} tabIndex={-1}>
                  {showPwd ? <HiEyeOff /> : <HiEye />}
                </button>
              </div>
              {formik.touched.password && formik.errors.password && (
                <div className="form-error">⚠ {formik.errors.password}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
              <div className="input-wrapper">
                <HiLockClosed className="input-icon" />
                <input
                  id="confirmPassword"
                  type="password"
                  className={`form-control input-with-icon ${formik.touched.confirmPassword && formik.errors.confirmPassword ? 'is-invalid' : ''}`}
                  placeholder=""
                  {...formik.getFieldProps('confirmPassword')}
                />
              </div>
              {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                <div className="form-error">⚠ {formik.errors.confirmPassword}</div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={formik.isSubmitting}
              id="register-btn"
            >
              {formik.isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{' '}
            <Link to="/login" className="auth-link">Sign in</Link>
          </div>
        </div>
      </div>

      <div className="auth-bg-effects">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>
    </div>
  );
};

export default RegisterPage;
