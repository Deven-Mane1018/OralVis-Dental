const fs = require('fs');
const path = require('path');

class MockDatabase {
  constructor() {
    this.dbPath = path.join(__dirname, 'mockData.json');
    this.initializeDb();
  }

  initializeDb() {
    if (!fs.existsSync(this.dbPath)) {
      const initialData = {
        users: [
          {
            _id: '507f1f77bcf86cd799439011',
            name: 'Demo Patient',
            email: 'patient@demo.com',
            password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // demo123
            role: 'patient',
            phone: '+1234567890',
            isActive: true,
            createdAt: new Date().toISOString()
          },
          {
            _id: '507f1f77bcf86cd799439012',
            name: 'Demo Admin',
            email: 'admin@demo.com',
            password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // demo123
            role: 'admin',
            phone: '+1234567891',
            isActive: true,
            createdAt: new Date().toISOString()
          }
        ],
        submissions: []
      };
      fs.writeFileSync(this.dbPath, JSON.stringify(initialData, null, 2));
    }
  }

  readData() {
    try {
      const data = fs.readFileSync(this.dbPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading mock database:', error);
      return { users: [], submissions: [] };
    }
  }

  writeData(data) {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error('Error writing to mock database:', error);
      return false;
    }
  }

  // User operations
  findUser(query) {
    const data = this.readData();
    return data.users.find(user => {
      if (query.email) return user.email === query.email;
      if (query._id) return user._id === query._id;
      return false;
    });
  }

  createUser(userData) {
    const data = this.readData();
    const newUser = {
      _id: Date.now().toString(),
      ...userData,
      createdAt: new Date().toISOString()
    };
    data.users.push(newUser);
    this.writeData(data);
    return newUser;
  }

  // Submission operations
  findSubmissions(query = {}) {
    const data = this.readData();
    if (query.patientId) {
      return data.submissions.filter(sub => sub.patientId === query.patientId);
    }
    return data.submissions;
  }

  createSubmission(submissionData) {
    const data = this.readData();
    const newSubmission = {
      _id: Date.now().toString(),
      ...submissionData,
      createdAt: new Date().toISOString()
    };
    data.submissions.push(newSubmission);
    this.writeData(data);
    return newSubmission;
  }

  findSubmissionById(id) {
    const data = this.readData();
    return data.submissions.find(sub => sub._id === id);
  }

  updateSubmission(id, updateData) {
    const data = this.readData();
    const submissionIndex = data.submissions.findIndex(sub => sub._id === id);
    if (submissionIndex !== -1) {
      data.submissions[submissionIndex] = {
        ...data.submissions[submissionIndex],
        ...updateData,
        updatedAt: new Date().toISOString()
      };
      this.writeData(data);
      return data.submissions[submissionIndex];
    }
    return null;
  }
}

module.exports = new MockDatabase();