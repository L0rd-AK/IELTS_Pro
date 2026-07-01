'use client';

import { PageContainer } from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2 } from 'lucide-react';
import { getAllTestHistory, TestResult } from '@/services/test-history.service';

const DISTRIBUTION: { band: string; test: (s: number) => boolean }[] = [
	{ band: '4.5 & below', test: (s) => s <= 4.5 },
	{ band: '5.0-5.5', test: (s) => s >= 5 && s < 6 },
	{ band: '6.0-6.5', test: (s) => s >= 6 && s < 7 },
	{ band: '7.0-7.5', test: (s) => s >= 7 && s < 8 },
	{ band: '8.0-8.5', test: (s) => s >= 8 && s < 9 },
	{ band: '9.0', test: (s) => s >= 9 },
];

export function AdminDashboard() {
	const [users, setUsers] = useState<any[]>([]);
	const [history, setHistory] = useState<TestResult[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		Promise.all([
			fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users`).then((res) => res.json()),
			getAllTestHistory().catch(() => []),
		])
			.then(([usersData, historyData]) => {
				setUsers(Array.isArray(usersData) ? usersData : []);
				setHistory(Array.isArray(historyData) ? historyData : []);
			})
			.catch((err) => console.error(err))
			.finally(() => setLoading(false));
	}, []);

	const activeStudents = new Set(history.map((h) => h.email)).size;
	const averageScore = history.length
		? (history.reduce((acc, h) => acc + h.bandScore, 0) / history.length).toFixed(1)
		: '0.0';

	const studentStats = [
		{ name: 'Total Students', value: users.length },
		{ name: 'Active Students', value: activeStudents },
		{ name: 'Average Score', value: averageScore },
		{ name: 'Tests Taken', value: history.length },
	];

	const scoreDistribution = DISTRIBUTION.map((d) => ({
		band: d.band,
		count: history.filter((h) => d.test(h.bandScore)).length,
	}));

	if (loading) {
		return (
			<PageContainer title="Admin Dashboard" description="Overview of student performance and system statistics">
				<div className="flex items-center justify-center py-20">
					<Loader2 className="w-8 h-8 animate-spin" />
				</div>
			</PageContainer>
		);
	}

	return (
		<PageContainer title="Admin Dashboard" description="Overview of student performance and system statistics">
			<div className="grid gap-6">
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
					{studentStats.map((stat, index) => (
						<Card key={index}>
							<CardHeader className="pb-2">
								<CardTitle className="text-sm font-medium">{stat.name}</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="text-3xl font-bold">{stat.value}</div>
							</CardContent>
						</Card>
					))}
				</div>

				<Card>
					<CardHeader>
						<CardTitle>Score Distribution</CardTitle>
						<CardDescription>Band score distribution across all tests taken</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="h-80 w-full">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={scoreDistribution} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
									<CartesianGrid strokeDasharray="3 3" />
									<XAxis dataKey="band" />
									<YAxis allowDecimals={false} />
									<Tooltip />
									<Bar dataKey="count" fill="hsl(var(--primary))" />
								</BarChart>
							</ResponsiveContainer>
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>All Users</CardTitle>
						<CardDescription>List of all registered users in the system</CardDescription>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Name</TableHead>
									<TableHead>Email</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Join Date</TableHead>
									<TableHead>Last Active</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{users.map((user: any) => (
									<TableRow key={user.email}>
										<TableCell className="font-medium">{user.name}</TableCell>
										<TableCell>{user.email}</TableCell>
										<TableCell className="capitalize">{user.role}</TableCell>
										<TableCell>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</TableCell>
										<TableCell>
											{new Date(user.lastActive || user.createdAt).toLocaleDateString()}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			</div>
		</PageContainer>
	);
}
