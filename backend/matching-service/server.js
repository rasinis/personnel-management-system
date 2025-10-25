const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

const pool = mysql.createPool(dbConfig);

// Proficiency level scoring
const PROFICIENCY_SCORE = {
    'Beginner': 1,
    'Intermediate': 2,
    'Expert': 3
};

// Experience level scoring
const EXPERIENCE_SCORE = {
    'Junior': 1,
    'Mid': 2,
    'Senior': 3
};

// Matching algorithm
app.get('/api/match/project/:projectId', async (req, res) => {
    const { projectId } = req.params;
    
    try {
        // Get project requirements
        const [projectRows] = await pool.execute(`
            SELECT p.*, 
                   GROUP_CONCAT(
                       CONCAT(s.name, ':', prs.required_proficiency)
                   ) as required_skills
            FROM projects p
            LEFT JOIN project_required_skills prs ON p.id = prs.project_id
            LEFT JOIN skills s ON prs.skill_id = s.id
            WHERE p.id = ?
            GROUP BY p.id
        `, [projectId]);

        if (projectRows.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const project = projectRows[0];
        const requiredSkills = project.required_skills ? 
            project.required_skills.split(',').map(skill => {
                const [name, level] = skill.split(':');
                return { name, required_proficiency: level };
            }) : [];

        // Get all available personnel with their skills
        const [personnelRows] = await pool.execute(`
            SELECT p.*, 
                   GROUP_CONCAT(
                       CONCAT(s.name, ':', ps.proficiency_level)
                   ) as skills,
                   COUNT(pa.id) as current_allocations
            FROM personnel p
            LEFT JOIN personnel_skills ps ON p.id = ps.personnel_id
            LEFT JOIN skills s ON ps.skill_id = s.id
            LEFT JOIN project_allocations pa ON p.id = pa.personnel_id 
                AND CURDATE() BETWEEN pa.start_date AND pa.end_date
            GROUP BY p.id
        `);

        const matches = [];

        for (const person of personnelRows) {
            const personSkills = person.skills ? 
                person.skills.split(',').map(skill => {
                    const [name, level] = skill.split(':');
                    return { name, proficiency_level: level };
                }) : [];

            // Calculate match score
            let matchScore = 0;
            let skillsMatched = 0;
            let totalRequiredSkills = requiredSkills.length;

            for (const requiredSkill of requiredSkills) {
                const personSkill = personSkills.find(ps => 
                    ps.name === requiredSkill.name
                );

                if (personSkill) {
                    const requiredScore = PROFICIENCY_SCORE[requiredSkill.required_proficiency];
                    const personScore = PROFICIENCY_SCORE[personSkill.proficiency_level];
                    
                    if (personScore >= requiredScore) {
                        skillsMatched++;
                        matchScore += (personScore - requiredScore + 1); // Bonus for higher proficiency
                    }
                }
            }

            // Add experience bonus
            const experienceBonus = EXPERIENCE_SCORE[person.experience_level];
            matchScore += experienceBonus;

            // Calculate match percentage
            const skillMatchRatio = totalRequiredSkills > 0 ? skillsMatched / totalRequiredSkills : 0;
            const finalScore = (matchScore / (totalRequiredSkills * 3 + 3)) * 100; // Normalize to 100

            // Availability score (lower current allocations = higher availability)
            const availabilityScore = Math.max(0, 100 - (person.current_allocations * 20));

            const overallScore = (finalScore * 0.7) + (availabilityScore * 0.3);

            if (skillsMatched > 0) {
                matches.push({
                    personnel_id: person.id,
                    name: person.name,
                    role_title: person.role_title,
                    experience_level: person.experience_level,
                    match_score: Math.round(overallScore),
                    skills_match_percentage: Math.round((skillsMatched / totalRequiredSkills) * 100),
                    skills_matched: skillsMatched,
                    total_required_skills: totalRequiredSkills,
                    availability_score: availabilityScore,
                    current_allocations: person.current_allocations,
                    skills: personSkills
                });
            }
        }

        // Sort by match score (descending)
        matches.sort((a, b) => b.match_score - a.match_score);

        res.json({
            project: {
                id: project.id,
                name: project.name,
                required_skills: requiredSkills
            },
            matches
        });
    } catch (error) {
        console.error('Error in matching algorithm:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Matching service running on port ${PORT}`);
});