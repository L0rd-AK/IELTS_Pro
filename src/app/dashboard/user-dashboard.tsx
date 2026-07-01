'use client';

import { PageContainer } from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { SSLCommercePayment } from '@/components/payment/ssl-commerce';
import { CertificatePreview } from '@/components/certificate/preview';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getTestHistory, TestResult, TestType } from '@/services/test-history.service';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const SKILLS: { key: TestType; label: string }[] = [
	{ key: 'reading', label: 'Reading' },
	{ key: 'writing', label: 'Writing' },
	{ key: 'listening', label: 'Listening' },
	{ key: 'speaking', label: 'Speaking' },
];

export function UserDashboard() {
	const { user } = useAuth();
	const [history, setHistory] = useState<TestResult[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!user?.email) return;
		let active = true;
		setLoading(true);
		getTestHistory(user.email)
			.then((data) => {
				if (active) setHistory(data);
			})
			.catch((err) => {
				if (active) setError(err instanceof Error ? err.message : 'Failed to load history');
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [user]);

	// history is oldest-first, so the last match for a skill is the most recent.
	const latestForSkill = (skill: TestType): number | null => {
		const entries = history.filter((h) => h.testType === skill);
		return entries.length ? entries[entries.length - 1].bandScore : null;
	};

	const breakdown = SKILLS.map((s) => ({ name: s.label, score: latestForSkill(s.key) ?? 0 }));
	const availableLatest = SKILLS.map((s) => latestForSkill(s.key)).filter(
		(v): v is number => v !== null
	);
	const overallScore = availableLatest.length
		? (availableLatest.reduce((a, b) => a + b, 0) / availableLatest.length).toFixed(1)
		: '0.0';

	const progressData = history.map((h) => ({
		name: new Date(h.date).toLocaleDateString(),
		score: h.bandScore,
		testType: h.testType,
	}));

	const recent = [...history].reverse().slice(0, 10);

	const handlePaymentSuccess = async () => {
		const response = await fetch('/api/certificate/download');
		const blob = await response.blob();
		const url = window.URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'ielts-certificate.pdf';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	};

	const handlePaymentError = (error: string) => {
		console.error(error);
	};

	if (loading) {
		return (
			<PageContainer title="Student Dashboard" description="Your IELTS progress and performance.">
				<div className="flex items-center justify-center py-20">
					<Loader2 className="w-8 h-8 animate-spin" />
				</div>
			</PageContainer>
		);
	}

	if (error) {
		return (
			<PageContainer title="Student Dashboard" description="Your IELTS progress and performance.">
				<div className="text-center text-red-500 py-20">{error}</div>
			</PageContainer>
		);
	}

	if (history.length === 0) {
		return (
			<PageContainer title="Student Dashboard" description="Your IELTS progress and performance.">
				<Card className="text-center">
					<CardHeader>
						<CardTitle>No tests taken yet</CardTitle>
						<CardDescription>Complete a test to see your band scores and progress here.</CardDescription>
					</CardHeader>
					<CardContent>
						<Button asChild>
							<Link href="/test-selection">Take a Test</Link>
						</Button>
					</CardContent>
				</Card>
			</PageContainer>
		);
	}

	return (
		<PageContainer title="Student Dashboard" description="Your IELTS progress and performance.">
			<div className="grid gap-6">
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
					<Card className="lg:col-span-1">
						<CardHeader className="pb-2">
							<CardTitle className="text-sm font-medium">Overall Band Score</CardTitle>
							<CardDescription>Based on your latest tests</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="text-4xl font-bold text-primary">{overallScore}</div>
							<p className="text-xs text-muted-foreground">out of 9.0</p>
							<Progress value={(Number(overallScore) / 9) * 100} className="mt-3 h-2" />
						</CardContent>
					</Card>

					{SKILLS.map((skill) => {
						const score = latestForSkill(skill.key);
						return (
							<Card key={skill.key}>
								<CardHeader className="pb-2">
									<CardTitle className="text-sm font-medium">{skill.label} Score</CardTitle>
									<CardDescription>Your latest result</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="text-3xl font-bold">{score !== null ? score : '—'}</div>
									<p className="text-xs text-muted-foreground">out of 9.0</p>
									<Progress value={((score ?? 0) / 9) * 100} className="mt-3 h-2" />
								</CardContent>
							</Card>
						);
					})}
				</div>

				<Tabs defaultValue="bar" className="w-full">
					<TabsList className="grid w-full grid-cols-2 mb-6">
						<TabsTrigger value="bar">Score Breakdown</TabsTrigger>
						<TabsTrigger value="line">Progress Over Time</TabsTrigger>
					</TabsList>
					<TabsContent value="bar" className="border rounded-lg p-6">
						<h3 className="text-xl font-semibold mb-4">Score Breakdown</h3>
						<div className="h-80 w-full">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={breakdown} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
									<CartesianGrid strokeDasharray="3 3" />
									<XAxis dataKey="name" />
									<YAxis domain={[0, 9]} ticks={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]} />
									<Tooltip />
									<Bar dataKey="score" fill="hsl(var(--primary))" />
								</BarChart>
							</ResponsiveContainer>
						</div>
					</TabsContent>
					<TabsContent value="line" className="border rounded-lg p-6">
						<h3 className="text-xl font-semibold mb-4">Progress Over Time</h3>
						<div className="h-80 w-full">
							<ResponsiveContainer width="100%" height="100%">
								<LineChart data={progressData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
									<CartesianGrid strokeDasharray="3 3" />
									<XAxis dataKey="name" />
									<YAxis domain={[0, 9]} ticks={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]} />
									<Tooltip />
									<Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} />
								</LineChart>
							</ResponsiveContainer>
						</div>
					</TabsContent>
				</Tabs>

				<Card>
					<CardHeader>
						<CardTitle>Recent Activity</CardTitle>
						<CardDescription>Your latest test attempts</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="space-y-4">
							{recent.map((item, index) => (
								<div key={item._id ?? index} className="flex items-center justify-between border-b pb-4 last:border-0">
									<div>
										<p className="font-medium capitalize">{item.testType} Test</p>
										<p className="text-sm text-muted-foreground">{new Date(item.date).toLocaleDateString()}</p>
									</div>
									<div className="text-center">
										<p className="text-xs text-muted-foreground">Band Score</p>
										<p className="font-medium">{item.bandScore}</p>
									</div>
								</div>
							))}
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>IELTS Certificate</CardTitle>
						<CardDescription>Download your official IELTS certificate</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex flex-col items-start gap-4">
							<div className="relative w-full group cursor-pointer">
								<div className="filter blur-[2px] group-hover:blur-[4px] transition-all">
									<CertificatePreview name={user?.displayName || 'Your Name'} overallScore={overallScore} />
								</div>
								<div className="absolute inset-0 bg-black/40 flex items-center justify-center flex-col gap-2">
									<p className="text-white text-lg font-semibold">Preview Only</p>
									<p className="text-white/80 text-sm">Purchase to download clear version</p>
								</div>
							</div>
							<div className="flex items-center justify-between w-full">
								<p className="text-sm text-muted-foreground">Certificate cost: $50 USD</p>
								<SSLCommercePayment amount={50} onSuccess={handlePaymentSuccess} onError={handlePaymentError} />
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</PageContainer>
	);
}
