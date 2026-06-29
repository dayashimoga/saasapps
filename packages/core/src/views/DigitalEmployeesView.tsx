import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select } from '@monorepo/ui';
import { useEmployees } from '@monorepo/api-sdk';
import { Users, Plus, Trash2, Edit3, Play, Pause, Power, Cpu, Target, Briefcase, Activity } from 'lucide-react';

export const DigitalEmployeesView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const { data: employees, isLoading, addEmployee, updateEmployee, deleteEmployee } = useEmployees({ q: searchQuery, department: deptFilter });

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [prompt, setPrompt] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [goalsInput, setGoalsInput] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState('');

  const handleCreate = async () => {
    if (!name || !role) {
      onNotify('Validation', 'Agent name and role are required.', 'warning');
      return;
    }
    const skills = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
    const goals = goalsInput.split(',').map(g => g.trim()).filter(Boolean);
    await addEmployee({
      name,
      role,
      department: department || 'General',
      systemPrompt: prompt,
      status: 'idle',
      skills: skills.length ? skills : ['General'],
      goals,
      activityLog: [],
    });
    setName(''); setRole(''); setDepartment(''); setPrompt(''); setSkillsInput(''); setGoalsInput('');
    onNotify('Agent Synthesized', `${name} has been deployed to the Digital Employees cluster.`, 'success');
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    await updateEmployee({ id, data: { status: newStatus } });
    onNotify('Status Updated', `Agent status changed to ${newStatus}.`, 'info');
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteEmployee(deleteTarget);
      setDeleteTarget(null);
      onNotify('Agent Removed', 'Digital employee has been decommissioned.', 'success');
    }
  };

  const filteredEmployees = employees?.filter(emp => {
    if (activeTab === 'working') return emp.status === 'working';
    if (activeTab === 'idle') return emp.status === 'idle';
    if (activeTab === 'offline') return emp.status === 'paused' || emp.status === 'offline';
    return true;
  });

  const totalEmployees = employees?.length || 0;
  const workingCount = employees?.filter(e => e.status === 'working').length || 0;
  const idleCount = employees?.filter(e => e.status === 'idle').length || 0;
  const departments = [...new Set(employees?.map(e => e.department || 'General').filter(Boolean) || [])];

  const statusColors: Record<string, string> = {
    working: 'bg-emerald-500/10 text-emerald-500',
    idle: 'bg-slate-200 dark:bg-slate-800 text-slate-400',
    paused: 'bg-amber-500/10 text-amber-500',
    offline: 'bg-rose-500/10 text-rose-500',
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard label="Total Agents" value={totalEmployees} icon={<Users className="w-5 h-5" />} />
        <StatCard label="Active" value={workingCount} icon={<Activity className="w-5 h-5" />} />
        <StatCard label="Idle" value={idleCount} icon={<Pause className="w-5 h-5" />} />
        <StatCard label="Departments" value={departments.length} icon={<Briefcase className="w-5 h-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex gap-3 items-center flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search agents..." />
            </div>
            {departments.length > 1 && (
              <Select
                value={deptFilter}
                onChange={setDeptFilter}
                placeholder="All Departments"
                options={departments.map(d => ({ value: d, label: d }))}
              />
            )}
          </div>

          <Tabs
            tabs={[
              { id: 'all', label: 'All Agents', count: totalEmployees },
              { id: 'working', label: 'Working', count: workingCount },
              { id: 'idle', label: 'Idle', count: idleCount },
              { id: 'offline', label: 'Offline' },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

          {isLoading ? (
            <LoadingState />
          ) : filteredEmployees && filteredEmployees.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEmployees.map(emp => (
                <Card key={emp.id} className="flex flex-col justify-between min-h-[200px] group">
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold text-base">{emp.name}</h3>
                      <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full ${statusColors[emp.status] || statusColors.idle}`}>
                        {emp.status}
                      </span>
                    </div>
                    <p className="text-xs text-indigo-500 font-bold mb-1">{emp.role}</p>
                    {emp.department && <Badge variant="default" size="sm">{emp.department}</Badge>}
                    <p className="text-xs text-slate-400 line-clamp-2 mt-2">{emp.systemPrompt}</p>
                    {emp.goals && emp.goals.length > 0 && (
                      <div className="mt-2">
                        <span className="text-[9px] font-bold text-slate-500 uppercase">Goals:</span>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {emp.goals.map((g: string, i: number) => (
                            <span key={i} className="text-[9px] font-bold bg-emerald-500/10 text-emerald-500 px-1.5 py-0.5 rounded">{g}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex gap-1.5 flex-wrap">
                      {emp.skills.map(s => (
                        <span key={s} className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-400">{s}</span>
                      ))}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {emp.status === 'idle' && (
                        <button onClick={() => handleStatusChange(emp.id, 'working')} className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/30" aria-label="Start agent">
                          <Play className="w-3.5 h-3.5 text-emerald-500" />
                        </button>
                      )}
                      {emp.status === 'working' && (
                        <button onClick={() => handleStatusChange(emp.id, 'paused')} className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/30" aria-label="Pause agent">
                          <Pause className="w-3.5 h-3.5 text-amber-500" />
                        </button>
                      )}
                      {emp.status === 'paused' && (
                        <button onClick={() => handleStatusChange(emp.id, 'idle')} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Reset agent">
                          <Power className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}
                      <button onClick={() => setDeleteTarget(emp.id)} className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30" aria-label="Delete agent">
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState title="No Digital Employees" description="Synthesize your first AI agent to automate workflows and tasks." actionLabel="Create Agent" />
          )}
        </div>

        <Card className="h-fit">
          <h3 className="font-bold text-base mb-4 flex items-center gap-2"><Cpu className="w-4 h-4" /> Synthesize Agent</h3>
          <div className="space-y-4">
            <input type="text" placeholder="Agent Name" value={name} onChange={e => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            <input type="text" placeholder="Role Scope (e.g., Data Analyst)" value={role} onChange={e => setRole(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            <input type="text" placeholder="Department (e.g., Engineering)" value={department} onChange={e => setDepartment(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            <textarea placeholder="System Prompt instructions" value={prompt} onChange={e => setPrompt(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm h-20 resize-none text-slate-900 dark:text-slate-100" />
            <input type="text" placeholder="Skills (comma-separated)" value={skillsInput} onChange={e => setSkillsInput(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            <input type="text" placeholder="Goals (comma-separated)" value={goalsInput} onChange={e => setGoalsInput(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            <Button variant="primary" className="w-full" onClick={handleCreate}><Plus className="w-3.5 h-3.5" /> Deploy Agent</Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Decommission Agent"
        description="This will permanently remove this digital employee and all associated configuration."
        confirmLabel="Decommission"
      />
    </div>
  );
};
