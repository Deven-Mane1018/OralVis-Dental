// Database configuration to avoid circular dependencies
let useMockDb = false;

module.exports = {
  setMockDbStatus: (status) => {
    useMockDb = status;
  },
  getMockDbStatus: () => useMockDb
};