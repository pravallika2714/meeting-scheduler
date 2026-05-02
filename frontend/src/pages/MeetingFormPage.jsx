import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { createMeeting, getMeetingById, updateMeeting, getAllUsers } from '../services/meetingService';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import {
  HiCalendar, HiClock, HiLocationMarker, HiLink, HiUserGroup,
  HiArrowLeft, HiSave, HiDocumentText
} from 'react-icons/hi';
import './MeetingFormPage.css';

const MeetingFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = Boolean(id);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    // Fetch all users for participant selection
    getAllUsers()
      .then((res) => setUsers(res.data.users || []))
      .catch(() => {});

    if (isEdit) {
      getMeetingById(id)
        .then((res) => {
          const m = res.data.meeting;
          formik.setValues({
            title: m.title || '',
            description: m.description || '',
            date: m.date || '',
            time: m.time || '',
            duration: m.duration?.toString() || '60',
            location: m.location || 'Online',
            meetingLink: m.meetingLink || '',
            participants: m.participants?.map((p) => p._id) || [],
            status: m.status || 'scheduled',
          });
          setLoading(false);
        })
        .catch(() => {
          toast.error('Meeting not found');
          navigate('/meetings');
        });
    }
  }, [id]);

  const formik = useFormik({
    initialValues: {
      title: '',
      description: '',
      date: '',
      time: '',
      duration: '60',
      location: 'Online',
      meetingLink: '',
      participants: [],
      status: 'scheduled',
    },
    validationSchema: Yup.object({
      title: Yup.string().min(3, 'Min 3 characters').required('Title is required'),
      date: Yup.string().required('Date is required'),
      time: Yup.string().required('Time is required'),
      duration: Yup.number().min(5, 'Min 5 min').max(480, 'Max 8 hrs').required('Duration required'),
    }),
    onSubmit: async (values, { setSubmitting }) => {
      try {
        const payload = {
          ...values,
          duration: Number(values.duration),
        };
        if (isEdit) {
          await updateMeeting(id, payload);
          toast.success('Meeting updated successfully! ✅');
        } else {
          await createMeeting(payload);
          toast.success('Meeting created successfully! 🎉');
        }
        navigate('/meetings');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Something went wrong');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const toggleParticipant = (userId) => {
    const current = formik.values.participants;
    if (current.includes(userId)) {
      formik.setFieldValue('participants', current.filter((id) => id !== userId));
    } else {
      formik.setFieldValue('participants', [...current, userId]);
    }
  };

  if (loading) return <div className="spinner-overlay"><div className="spinner"></div></div>;

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="form-page-header">
          <button className="btn btn-outline btn-sm" onClick={() => navigate(-1)} id="back-btn">
            <HiArrowLeft /> Back
          </button>
          <div>
            <h1>{isEdit ? 'Edit Meeting' : 'Schedule New Meeting'}</h1>
            <p>{isEdit ? 'Update meeting details' : 'Fill in the details to create a new meeting'}</p>
          </div>
        </div>

        <form onSubmit={formik.handleSubmit} noValidate className="meeting-form-layout">
          {/* Main Fields */}
          <div className="form-section">
            <h3 className="form-section-title"><HiDocumentText /> Meeting Details</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="title">Meeting Title *</label>
              <input
                id="title"
                type="text"
                className={`form-control ${formik.touched.title && formik.errors.title ? 'is-invalid' : ''}`}
                placeholder="e.g. Weekly Team Standup"
                {...formik.getFieldProps('title')}
              />
              {formik.touched.title && formik.errors.title && (
                <div className="form-error">⚠ {formik.errors.title}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="description">Description</label>
              <textarea
                id="description"
                className="form-control"
                placeholder="Add meeting agenda, notes, or any relevant details..."
                rows={4}
                {...formik.getFieldProps('description')}
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="date">
                  <HiCalendar style={{display:'inline', marginRight:'4px'}} /> Date *
                </label>
                <input
                  id="date"
                  type="date"
                  className={`form-control ${formik.touched.date && formik.errors.date ? 'is-invalid' : ''}`}
                  {...formik.getFieldProps('date')}
                />
                {formik.touched.date && formik.errors.date && (
                  <div className="form-error">⚠ {formik.errors.date}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="time">
                  <HiClock style={{display:'inline', marginRight:'4px'}} /> Time *
                </label>
                <input
                  id="time"
                  type="time"
                  className={`form-control ${formik.touched.time && formik.errors.time ? 'is-invalid' : ''}`}
                  {...formik.getFieldProps('time')}
                />
                {formik.touched.time && formik.errors.time && (
                  <div className="form-error">⚠ {formik.errors.time}</div>
                )}
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="duration">Duration (minutes)</label>
                <select id="duration" className="form-control" {...formik.getFieldProps('duration')}>
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">1 hour</option>
                  <option value="90">1.5 hours</option>
                  <option value="120">2 hours</option>
                  <option value="180">3 hours</option>
                  <option value="240">4 hours</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="status">Status</label>
                <select id="status" className="form-control" {...formik.getFieldProps('status')}>
                  <option value="scheduled">Scheduled</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="location">
                <HiLocationMarker style={{display:'inline', marginRight:'4px'}} /> Location
              </label>
              <input
                id="location"
                type="text"
                className="form-control"
                placeholder="e.g. Conference Room A, or Online"
                {...formik.getFieldProps('location')}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="meetingLink">
                <HiLink style={{display:'inline', marginRight:'4px'}} /> Meeting Link (optional)
              </label>
              <input
                id="meetingLink"
                type="url"
                className="form-control"
                placeholder="https://meet.google.com/..."
                {...formik.getFieldProps('meetingLink')}
              />
            </div>
          </div>

          {/* Participants Section */}
          <div className="form-section">
            <h3 className="form-section-title">
              <HiUserGroup /> Participants
              {formik.values.participants.length > 0 && (
                <span className="participants-count">{formik.values.participants.length} selected</span>
              )}
            </h3>

            {users.length === 0 ? (
              <p className="text-muted text-sm">No other users registered yet.</p>
            ) : (
              <div className="participants-list">
                {users.map((u) => {
                  const selected = formik.values.participants.includes(u._id);
                  return (
                    <div
                      key={u._id}
                      className={`participant-item ${selected ? 'selected' : ''}`}
                      onClick={() => toggleParticipant(u._id)}
                      id={`participant-${u._id}`}
                    >
                      <div className="participant-avatar">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="participant-info">
                        <span className="participant-name">{u.name}</span>
                        <span className="participant-email">{u.email}</span>
                      </div>
                      {selected && <div className="participant-check">✓</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate(-1)}
              id="cancel-form-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={formik.isSubmitting}
              id="submit-meeting-btn"
            >
              <HiSave />
              {formik.isSubmitting
                ? isEdit ? 'Saving...' : 'Creating...'
                : isEdit ? 'Save Changes' : 'Create Meeting'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MeetingFormPage;
