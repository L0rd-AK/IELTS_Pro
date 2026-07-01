'use client';

import { PageContainer } from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, LineChart, Line } from 'recharts';
import { Calendar } from '@/components/ui/calendar';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getTestHistory, TestResult, TestType } from '@/services/test-history.service';

const SKILL_META: { key: TestType; label: string; color: string }[] = [
  { key: 'reading', label: 'Reading', color: '#3b82f6' },
  { key: 'writing', label: 'Writing', color: '#10b981' },
  { key: 'listening', label: 'Listening', color: '#f59e0b' },
  { key: 'speaking', label: 'Speaking', color: '#8b5cf6' },
];

// Chart series for one skill: its attempts oldest-first, labelled Test 1..N.
function seriesFor(history: TestResult[], skill: TestType) {
  return history
    .filter((h) => h.testType === skill)
    .map((h, i) => ({ name: `Test ${i + 1}`, score: h.bandScore }));
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ProgressTracking() {
  const { user } = useAuth();
  const [history, setHistory] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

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

  const skillData = SKILL_META.map((s) => ({ ...s, data: seriesFor(history, s.key) }));

  // Table rows newest-first, per-skill numbered for a friendly label.
  const skillCounts: Record<string, number> = {};
  const tableData = history.map((h) => {
    skillCounts[h.testType] = (skillCounts[h.testType] || 0) + 1;
    return {
      id: h._id ?? `${h.testType}-${h.date}`,
      test: `${cap(h.testType)} Test ${skillCounts[h.testType]}`,
      date: h.date,
      score: h.bandScore,
    };
  });
  const rowsNewestFirst = [...tableData].reverse();

  const filteredData = date
    ? rowsNewestFirst.filter((item) => new Date(item.date).toDateString() === date.toDateString())
    : rowsNewestFirst;

  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const page = Math.min(currentPage, totalPages);
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const handleSelectDate = (d: Date | undefined) => {
    setDate(d);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <PageContainer title="Progress Tracking" description="Track your IELTS performance over time and identify areas for improvement.">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer title="Progress Tracking" description="Track your IELTS performance over time and identify areas for improvement.">
        <div className="text-center text-red-500 py-20">{error}</div>
      </PageContainer>
    );
  }

  if (history.length === 0) {
    return (
      <PageContainer title="Progress Tracking" description="Track your IELTS performance over time and identify areas for improvement.">
        <Card className="text-center">
          <CardHeader>
            <CardTitle>No test history yet</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">Take a test to start tracking your progress.</p>
            <Button asChild>
              <a href="/test-selection">Take a Test</a>
            </Button>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer title="Progress Tracking" description="Track your IELTS performance over time and identify areas for improvement.">
      <Tabs defaultValue="charts" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="charts">Performance Charts</TabsTrigger>
          <TabsTrigger value="history">Test History</TabsTrigger>
        </TabsList>

        <TabsContent value="charts" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {skillData.map((skill) => (
              <Card key={skill.key}>
                <CardHeader>
                  <CardTitle>{skill.label} Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  {skill.data.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-16 text-center">No {skill.label.toLowerCase()} tests yet.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={skill.data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 9]} ticks={[0, 3, 4, 5, 6, 7, 8, 9]} />
                        <Tooltip />
                        <Area type="monotone" dataKey="score" stroke={skill.color} fill={skill.color} fillOpacity={0.2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Overall Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" allowDuplicatedCategory={false} />
                    <YAxis domain={[0, 9]} ticks={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]} />
                    <Tooltip />
                    {skillData.map((skill) => (
                      <Line key={skill.key} data={skill.data} name={skill.label} dataKey="score" stroke={skill.color} strokeWidth={2} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="md:col-span-3">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Test History</span>
                  {date && (
                    <Button variant="ghost" size="sm" onClick={() => handleSelectDate(undefined)}>
                      Show all
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="p-3 text-left font-medium">Test</th>
                        <th className="p-3 text-left font-medium">Date</th>
                        <th className="p-3 text-left font-medium">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentItems.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="p-6 text-center text-muted-foreground">
                            No tests on the selected date.
                          </td>
                        </tr>
                      ) : (
                        currentItems.map((item) => (
                          <tr key={item.id} className="border-b">
                            <td className="p-3">{item.test}</td>
                            <td className="p-3">{new Date(item.date).toLocaleDateString()}</td>
                            <td className="p-3">
                              <span className="font-medium">{item.score}</span>
                              <span className="text-muted-foreground text-sm ml-1">/9.0</span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={page === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CalendarIcon className="h-5 w-5 mr-2" />
                  <span>Calendar</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar mode="single" selected={date} onSelect={handleSelectDate} className="rounded-md border" />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
