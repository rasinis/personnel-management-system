const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Database connection
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Routes

// Get all personnel with their skills
app.get('/api/personnel', async (req, res) => {
    try {
        const [personnel] = await pool.execute(`
            SELECT p.*, 
                   GROUP_CONCAT(
                       CONCAT(s.name, ':', ps.proficiency_level)
                   ) as skills
            FROM personnel p
            LEFT JOIN personnel_skills ps ON p.id = ps.personnel_id
            LEFT JOIN skills s ON ps.skill_id = s.id
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `);

        const formattedPersonnel = personnel.map(person => ({
            ...person,
            skills: person.skills ? person.skills.split(',').map(skill => {
                const [name, level] = skill.split(':');
                return { name, proficiency_level: level };
            }) : []
        }));

        res.json(formattedPersonnel);
    } catch (error) {
        console.error('Error fetching personnel:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create new personnel
app.post('/api/personnel', async (req, res) => {
    const { name, role_title, experience_level, skills } = req.body;
    
    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Insert personnel
            const [result] = await connection.execute(
                'INSERT INTO personnel (name, role_title, experience_level) VALUES (?, ?, ?)',
                [name, role_title, experience_level]
            );

            const personnelId = result.insertId;

            // Insert skills
            if (skills && skills.length > 0) {
                for (const skill of skills) {
                    // Get or create skill
                    let [skillRows] = await connection.execute(
                        'SELECT id FROM skills WHERE name = ?',
                        [skill.name]
                    );

                    let skillId;
                    if (skillRows.length === 0) {
                        const [skillResult] = await connection.execute(
                            'INSERT INTO skills (name, category) VALUES (?, ?)',
                            [skill.name, skill.category || 'Other']
                        );
                        skillId = skillResult.insertId;
                    } else {
                        skillId = skillRows[0].id;
                    }

                    // Insert personnel skill
                    await connection.execute(
                        'INSERT INTO personnel_skills (personnel_id, skill_id, proficiency_level) VALUES (?, ?, ?)',
                        [personnelId, skillId, skill.proficiency_level]
                    );
                }
            }

            await connection.commit();
            connection.release();

            res.status(201).json({ id: personnelId, message: 'Personnel created successfully' });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Error creating personnel:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update personnel
app.put('/api/personnel/:id', async (req, res) => {
    const { id } = req.params;
    const { name, role_title, experience_level, skills } = req.body;
    
    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Update personnel
            await connection.execute(
                'UPDATE personnel SET name = ?, role_title = ?, experience_level = ? WHERE id = ?',
                [name, role_title, experience_level, id]
            );

            // Remove existing skills
            await connection.execute(
                'DELETE FROM personnel_skills WHERE personnel_id = ?',
                [id]
            );

            // Insert new skills
            if (skills && skills.length > 0) {
                for (const skill of skills) {
                    let [skillRows] = await connection.execute(
                        'SELECT id FROM skills WHERE name = ?',
                        [skill.name]
                    );

                    let skillId;
                    if (skillRows.length === 0) {
                        const [skillResult] = await connection.execute(
                            'INSERT INTO skills (name, category) VALUES (?, ?)',
                            [skill.name, skill.category || 'Other']
                        );
                        skillId = skillResult.insertId;
                    } else {
                        skillId = skillRows[0].id;
                    }

                    await connection.execute(
                        'INSERT INTO personnel_skills (personnel_id, skill_id, proficiency_level) VALUES (?, ?, ?)',
                        [id, skillId, skill.proficiency_level]
                    );
                }
            }

            await connection.commit();
            connection.release();

            res.json({ message: 'Personnel updated successfully' });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Error updating personnel:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete personnel
app.delete('/api/personnel/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        await pool.execute('DELETE FROM personnel WHERE id = ?', [id]);
        res.json({ message: 'Personnel deleted successfully' });
    } catch (error) {
        console.error('Error deleting personnel:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all skills
app.get('/api/skills', async (req, res) => {
    try {
        const [skills] = await pool.execute(`
            SELECT * FROM skills ORDER BY category, name
        `);
        res.json(skills);
    } catch (error) {
        console.error('Error fetching skills:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Projects CRUD
app.get('/api/projects', async (req, res) => {
    try {
        const [projects] = await pool.execute(`
            SELECT p.*, 
                   GROUP_CONCAT(
                       CONCAT(s.name, ':', prs.required_proficiency)
                   ) as required_skills,
                   COUNT(pa.id) as current_team_size
            FROM projects p
            LEFT JOIN project_required_skills prs ON p.id = prs.project_id
            LEFT JOIN skills s ON prs.skill_id = s.id
            LEFT JOIN project_allocations pa ON p.id = pa.project_id 
                AND CURDATE() BETWEEN pa.start_date AND pa.end_date
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `);

        const formattedProjects = projects.map(project => ({
            ...project,
            required_skills: project.required_skills ? project.required_skills.split(',').map(skill => {
                const [name, level] = skill.split(':');
                return { name, required_proficiency: level };
            }) : [],
            current_team_size: parseInt(project.current_team_size)
        }));

        res.json(formattedProjects);
    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/projects', async (req, res) => {
    const { name, description, start_date, end_date, status, team_capacity, required_skills } = req.body;
    
    try {
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Insert project
            const [result] = await connection.execute(
                'INSERT INTO projects (name, description, start_date, end_date, status, team_capacity) VALUES (?, ?, ?, ?, ?, ?)',
                [name, description, start_date, end_date, status, team_capacity]
            );

            const projectId = result.insertId;

            // Insert required skills
            if (required_skills && required_skills.length > 0) {
                for (const skill of required_skills) {
                    let [skillRows] = await connection.execute(
                        'SELECT id FROM skills WHERE name = ?',
                        [skill.name]
                    );

                    let skillId;
                    if (skillRows.length === 0) {
                        const [skillResult] = await connection.execute(
                            'INSERT INTO skills (name, category) VALUES (?, ?)',
                            [skill.name, skill.category || 'Other']
                        );
                        skillId = skillResult.insertId;
                    } else {
                        skillId = skillRows[0].id;
                    }

                    await connection.execute(
                        'INSERT INTO project_required_skills (project_id, skill_id, required_proficiency) VALUES (?, ?, ?)',
                        [projectId, skillId, skill.required_proficiency]
                    );
                }
            }

            await connection.commit();
            connection.release();

            res.status(201).json({ id: projectId, message: 'Project created successfully' });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Error creating project:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get project matches
app.get('/api/projects/:id/matches', async (req, res) => {
    const { id } = req.params;
    
    try {
        // Call matching service
        const response = await axios.get(`${process.env.MATCHING_SERVICE_URL}/api/match/project/${id}`);
        res.json(response.data);
    } catch (error) {
        console.error('Error getting matches:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Allocate personnel to project
app.post('/api/projects/:projectId/allocate', async (req, res) => {
    const { projectId } = req.params;
    const { personnel_id, start_date, end_date, allocation_percentage } = req.body;
    
    try {
        await pool.execute(
            'INSERT INTO project_allocations (project_id, personnel_id, start_date, end_date, allocation_percentage) VALUES (?, ?, ?, ?, ?)',
            [projectId, personnel_id, start_date, end_date, allocation_percentage || 100]
        );

        res.json({ message: 'Personnel allocated successfully' });
    } catch (error) {
        console.error('Error allocating personnel:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Historical user growth report
app.get('/api/reports/user-growth', async (req, res) => {
    try {
        const [data] = await pool.execute(`
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as count,
                SUM(COUNT(*)) OVER (ORDER BY DATE(created_at)) as cumulative_total
            FROM personnel 
            GROUP BY DATE(created_at)
            ORDER BY date
        `);
        res.json(data);
    } catch (error) {
        console.error('Error fetching user growth report:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Personnel utilization report
app.get('/api/reports/utilization', async (req, res) => {
    try {
        const [data] = await pool.execute(`
            SELECT 
                p.id,
                p.name,
                p.role_title,
                COALESCE(SUM(
                    DATEDIFF(
                        LEAST(pa.end_date, DATE_ADD(CURDATE(), INTERVAL 3 MONTH)),
                        GREATEST(pa.start_date, CURDATE())
                    ) * pa.allocation_percentage / 100
                ), 0) as allocated_days
            FROM personnel p
            LEFT JOIN project_allocations pa ON p.id = pa.personnel_id 
                AND pa.start_date <= DATE_ADD(CURDATE(), INTERVAL 3 MONTH)
                AND pa.end_date >= CURDATE()
            GROUP BY p.id, p.name, p.role_title
        `);
        res.json(data);
    } catch (error) {
        console.error('Error fetching utilization report:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Search personnel with filters
app.get('/api/personnel/search', async (req, res) => {
    const { experience_level, skill, min_proficiency } = req.query;
    
    try {
        let query = `
            SELECT DISTINCT p.*, 
                   GROUP_CONCAT(
                       CONCAT(s.name, ':', ps.proficiency_level)
                   ) as skills
            FROM personnel p
            LEFT JOIN personnel_skills ps ON p.id = ps.personnel_id
            LEFT JOIN skills s ON ps.skill_id = s.id
            WHERE 1=1
        `;

        const params = [];

        if (experience_level) {
            query += ' AND p.experience_level = ?';
            params.push(experience_level);
        }

        if (skill) {
            query += ' AND s.name = ?';
            params.push(skill);
            
            if (min_proficiency) {
                query += ' AND ps.proficiency_level = ?';
                params.push(min_proficiency);
            }
        }

        query += ' GROUP BY p.id ORDER BY p.created_at DESC';

        const [personnel] = await pool.execute(query, params);

        const formattedPersonnel = personnel.map(person => ({
            ...person,
            skills: person.skills ? person.skills.split(',').map(skill => {
                const [name, level] = skill.split(':');
                return { name, proficiency_level: level };
            }) : []
        }));

        res.json(formattedPersonnel);
    } catch (error) {
        console.error('Error searching personnel:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Main service running on port ${PORT}`);
});