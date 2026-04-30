import React, { useState } from 'react';
import axios from 'axios';

const ResumeForm = () => {
  const [data, setData] = useState({
    name: '',
    email: '',
    phone: '',
    education: [''],
    experience: [''],
    skills: [''],
    projects: [''],
  });
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    setData({ ...data, [e.target.name]: e.target.value });
  };

  const handleArrayChange = (index, field, value) => {
    const arr = [...data[field]];
    arr[index] = value;
    setData({ ...data, [field]: arr });
  };

  const addItem = (field) => {
    setData({ ...data, [field]: [...data[field], ''] });
  };

  const removeItem = (field, index) => {
    const arr = data[field].filter((_, i) => i !== index);
    setData({ ...data, [field]: arr });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/resumes', data);
      setMessage('Saved successfully!');
    } catch (err) {
      setMessage('Error saving resume');
    }
  };

  return (
    <div className="container">
      <h2>Resume Builder</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Name:</label>
          <input name="name" value={data.name} onChange={handleChange} required />
        </div>
        <div>
          <label>Email:</label>
          <input name="email" type="email" value={data.email} onChange={handleChange} required />
        </div>
        <div>
          <label>Phone:</label>
          <input name="phone" value={data.phone} onChange={handleChange} />
        </div>

        {['education', 'experience', 'skills', 'projects'].map((field) => (
          <div key={field}>
            <label>{field.charAt(0).toUpperCase() + field.slice(1)}:</label>
            {data[field].map((item, index) => (
              <div key={index} className="array-item">
                <input
                  value={item}
                  onChange={(e) => handleArrayChange(index, field, e.target.value)}
                />
                <button type="button" onClick={() => removeItem(field, index)}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => addItem(field)}>Add</button>
          </div>
        ))}

        <button type="submit">Save Resume</button>
      </form>
      {message && <p>{message}</p>}

      <h3>Live Preview</h3>
      <div className="preview">
        <p><strong>Name:</strong> {data.name}</p>
        <p><strong>Email:</strong> {data.email}</p>
        <p><strong>Phone:</strong> {data.phone}</p>
        <div>
          <strong>Education:</strong>
          <ul>{data.education.map((e,i)=><li key={i}>{e}</li>)}</ul>
        </div>
        <div>
          <strong>Experience:</strong>
          <ul>{data.experience.map((e,i)=><li key={i}>{e}</li>)}</ul>
        </div>
        <div>
          <strong>Skills:</strong>
          <ul>{data.skills.map((e,i)=><li key={i}>{e}</li>)}</ul>
        </div>
        <div>
          <strong>Projects:</strong>
          <ul>{data.projects.map((e,i)=><li key={i}>{e}</li>)}</ul>
        </div>
      </div>
    </div>
  );
};

export default ResumeForm;
