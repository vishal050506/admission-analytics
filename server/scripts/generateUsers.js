const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const Team = require('../models/team.model');
const TeamMembership = require('../models/teamMembership.model');

const DEFAULT_PASSWORD = 'Password123!';

const TEAM_DEFINITIONS = [
  {
    name: 'North Admissions',
    description: 'Handles North India & Delhi NCR enquiries and admissions',
  },
  {
    name: 'South Admissions',
    description: 'Handles South India, Bengaluru, Chennai & Hyderabad admissions',
  },
  {
    name: 'West & Online Admissions',
    description: 'Handles West India & Pan-India online cohort admissions',
  },
];

const COUNSELLOR_NAMES = [
  'Aarav Sharma',
  'Priya Nair',
  'Rohan Mehta',
  'Sneha Kulkarni',
  'Vikram Singh',
  'Ananya Iyer',
  'Karan Malhotra',
  'Divya Reddy',
  'Siddharth Joshi',
  'Meera Krishnan',
  'Arjun Deshmukh',
  'Neha Gupta',
  'Rahul Verma',
  'Pooja Patel',
  'Aditya Rao',
  'Kavya Menon',
];

const generateUsers = async (now = new Date()) => {
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
  const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  const transferDate = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000);

  // 1. Create Teams
  const teams = await Team.insertMany(
    TEAM_DEFINITIONS.map((t) => ({ ...t, isActive: true }))
  );

  // 2. Create Admin (1) + Managers (3) + Counsellors (16) = 20 users
  const userDocs = [
    {
      name: 'System Admin',
      email: 'admin@admissions.local',
      passwordHash,
      role: 'admin',
      currentTeamId: null,
      isActive: true,
    },
  ];

  teams.forEach((team, idx) => {
    userDocs.push({
      name: `Manager ${team.name.split(' ')[0]}`,
      email: `manager${idx + 1}@admissions.local`,
      passwordHash,
      role: 'manager',
      currentTeamId: team._id,
      isActive: true,
    });
  });

  COUNSELLOR_NAMES.forEach((name, idx) => {
    const team = teams[idx % teams.length];
    userDocs.push({
      name,
      email: `counsellor${idx + 1}@admissions.local`,
      passwordHash,
      role: 'counsellor',
      currentTeamId: team._id,
      isActive: true,
    });
  });

  const users = await User.insertMany(userDocs);

  // Link each team's managerId
  const managers = users.filter((u) => u.role === 'manager');
  await Promise.all(
    teams.map((team, idx) =>
      Team.updateOne({ _id: team._id }, { $set: { managerId: managers[idx]._id } })
    )
  );

  // 3. Create historical TeamMemberships
  const memberships = [];
  const counsellors = users.filter((u) => u.role === 'counsellor');

  managers.forEach((manager) => {
    memberships.push({
      userId: manager._id,
      teamId: manager.currentTeamId,
      validFrom: oneYearAgo,
      validTo: null,
    });
  });

  // First 4 counsellors have a historical team transfer 120 days ago
  counsellors.forEach((counsellor, idx) => {
    if (idx < 4) {
      const currentTeamIdx = teams.findIndex(
        (t) => t._id.toString() === counsellor.currentTeamId.toString()
      );
      const previousTeam = teams[(currentTeamIdx + 2) % teams.length];

      memberships.push({
        userId: counsellor._id,
        teamId: previousTeam._id,
        validFrom: oneYearAgo,
        validTo: transferDate,
      });
      memberships.push({
        userId: counsellor._id,
        teamId: counsellor.currentTeamId,
        validFrom: transferDate,
        validTo: null,
      });
    } else {
      memberships.push({
        userId: counsellor._id,
        teamId: counsellor.currentTeamId,
        validFrom: oneYearAgo,
        validTo: null,
      });
    }
  });

  const insertedMemberships = await TeamMembership.insertMany(memberships);

  return {
    teams,
    users,
    counsellors,
    managers,
    memberships: insertedMemberships,
    defaultPassword: DEFAULT_PASSWORD,
  };
};

module.exports = generateUsers;
