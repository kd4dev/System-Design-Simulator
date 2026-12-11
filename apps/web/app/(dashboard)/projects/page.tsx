'use client';
import { useEffect, useState, useMemo } from 'react';
import { useProjectStore } from '../../../stores/project-store';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { CreateProjectModal } from '../../../components/ui/create-project-modal';
import { ConfirmDialog } from '../../../components/ui/confirm-dialog';
import { toast } from '../../../stores/toast-store';
import { projectsApi } from '../../../lib/api-services';
import { Project } from '../../../types/api';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  ArrowRight, 
  FolderKanban, 
  Clock, 
  Search, 
  Copy, 
  Layers, 
  SlidersHorizontal,
  X
} from 'lucide-react';
import Link from 'next/link';

export default function ProjectsPage() {
  const { projects, fetchProjects, isLoading } = useProjectStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  
  // Deletion modal state
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Rename modal state
  const [projectToRename, setProjectToRename] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Duplicating state
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        const timeA = new Date(a.updated_at || a.created_at || 0).getTime();
        const timeB = new Date(b.updated_at || b.created_at || 0).getTime();
        return timeB - timeA;
      });
  }, [projects, searchQuery, sortBy]);

  const handleDeleteConfirm = async () => {
    if (!projectToDelete) return;
    setIsDeleting(true);
    try {
      await useProjectStore.getState().deleteProject(projectToDelete.id);
      toast.success(`Project "${projectToDelete.name}" deleted`);
      setProjectToDelete(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete project');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectToRename || !renameValue.trim()) return;
    setIsRenaming(true);
    try {
      await useProjectStore.getState().updateProject(projectToRename.id, {
        name: renameValue.trim(),
      });
      toast.success('Project renamed');
      setProjectToRename(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to rename project');
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDuplicate = async (p: Project) => {
    setDuplicatingId(p.id);
    try {
      const fullProject = await projectsApi.get(p.id);
      await projectsApi.create(
        `${p.name} (Copy)`,
        p.description || '',
        fullProject.architecture || { schemaVersion: '1.0', nodes: [], edges: [], settings: {} }
      );
      await fetchProjects();
      toast.success(`Cloned "${p.name}" successfully`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to duplicate project');
    } finally {
      setDuplicatingId(null);
    }
  };

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-slate-50 dark:bg-[#090a0f] text-slate-900 dark:text-zinc-100 relative transition-colors">
      <div className="absolute inset-0 bg-dot-subtle pointer-events-none opacity-30" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 border-b border-slate-200 dark:border-[#1e2330] pb-6">
          <div>
            <div className="flex items-center gap-2 text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider mb-1.5">
              <Layers size={13} className="text-blue-500 dark:text-blue-400" />
              <span>Workspace Repository</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              System Architectures
            </h1>
            <p className="text-slate-600 dark:text-zinc-400 mt-1.5 text-xs max-w-xl leading-relaxed">
              Design, persist, and simulate distributed system models in your MongoDB Atlas cloud workspace.
            </p>
          </div>
          
          <Button 
            className="gap-2 bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold rounded-lg px-5 h-9 self-start md:self-auto shadow-sm transition-colors" 
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={15} /> New Architecture
          </Button>
        </div>

        {/* Filter & Controls Bar */}
        {projects.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search size={13} className="absolute left-3 top-2.5 text-slate-400 dark:text-zinc-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search architectures..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-8 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#1e2330] bg-white dark:bg-[#11131a] text-slate-900 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-blue-500 dark:focus:border-zinc-500 focus:ring-1 focus:ring-blue-500/20 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
              <div className="flex items-center gap-1.5 bg-white dark:bg-[#11131a] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1e2330]">
                <SlidersHorizontal size={12} className="text-slate-400 dark:text-zinc-500" />
                <span className="text-[11px] text-slate-500 dark:text-zinc-500">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent text-slate-800 dark:text-zinc-200 font-medium text-xs focus:outline-none cursor-pointer"
                >
                  <option value="updated" className="bg-white dark:bg-[#11131a] text-slate-900 dark:text-zinc-200">Recently Updated</option>
                  <option value="name" className="bg-white dark:bg-[#11131a] text-slate-900 dark:text-zinc-200">Alphabetical</option>
                </select>
              </div>

              <span className="text-slate-500 dark:text-zinc-500 text-[11px] font-mono">
                {filteredProjects.length} / {projects.length}
              </span>
            </div>
          </div>
        )}
        
        {/* Project Grid / Loading / Empty */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 bg-white dark:bg-[#11131a] border border-slate-200 dark:border-[#1e2330] rounded-xl animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-24 bg-white/70 dark:bg-[#11131a]/50 rounded-2xl border border-dashed border-slate-300 dark:border-[#1e2330] flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-500 dark:text-zinc-400 mb-4 shadow-inner">
              <FolderKanban size={24} />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-zinc-200 mb-1">No architectures yet</h3>
            <p className="text-slate-600 dark:text-zinc-400 text-xs max-w-sm mb-6 leading-relaxed">
              Create your first project from scratch or explore an industry-standard template to simulate traffic.
            </p>
            <Button 
              onClick={() => setIsModalOpen(true)} 
              className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold rounded-lg px-6 h-9"
            >
              <Plus size={14} className="mr-1.5" /> Create First Project
            </Button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-[#11131a]/50 rounded-xl border border-slate-200 dark:border-[#1e2330] flex flex-col items-center">
            <Search size={24} className="text-slate-400 dark:text-zinc-600 mb-2" />
            <h4 className="text-xs font-semibold text-slate-900 dark:text-zinc-300">No matching projects found</h4>
            <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-1">Nothing matched &quot;{searchQuery}&quot;</p>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setSearchQuery('')}
              className="mt-3 text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Clear filter
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProjects.map((p) => {
              const rawTime = p.updated_at || p.created_at || p.lastModified;
              const formattedDate = rawTime ? new Date(rawTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently';

              return (
                <Card 
                  key={p.id} 
                  className="group relative overflow-hidden bg-white dark:bg-[#11131a] border-slate-200 dark:border-[#1e2330] hover:border-slate-300 dark:hover:border-zinc-700/80 transition-all duration-200 flex flex-col justify-between h-48 rounded-xl shadow-xs hover:shadow-md"
                >
                  <Link href={`/editor/${p.id}`} className="block p-4 cursor-pointer flex-1 z-10">
                    <div className="flex justify-between items-start">
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-500 uppercase tracking-wider">Topology</span>
                        </div>
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-white transition-colors tracking-tight truncate">
                          {p.name}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                          {p.description || 'Custom distributed architecture topology.'}
                        </p>
                      </div>
                    </div>
                  </Link>

                  {/* Context Actions */}
                  <div className="px-4 py-2.5 border-t border-slate-100 dark:border-[#1e2330] bg-slate-50/70 dark:bg-[#0c0e14]/60 flex items-center justify-between z-10">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-zinc-500 font-mono">
                      <Clock size={11} />
                      <span>{formattedDate}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button 
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors"
                        title="Duplicate Project"
                        disabled={duplicatingId === p.id}
                        onClick={(e) => {
                          e.preventDefault();
                          handleDuplicate(p);
                        }}
                      >
                        <Copy size={12} className={duplicatingId === p.id ? 'animate-spin' : ''} />
                      </button>

                      <button 
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors"
                        title="Rename Project"
                        onClick={(e) => {
                          e.preventDefault();
                          setProjectToRename(p);
                          setRenameValue(p.name);
                        }}
                      >
                        <Edit3 size={12} />
                      </button>

                      <button 
                        className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-zinc-400 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors"
                        title="Delete Project"
                        onClick={(e) => {
                          e.preventDefault();
                          setProjectToDelete(p);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>

                      <Link
                        href={`/editor/${p.id}`}
                        className="p-1.5 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white dark:hover:text-black transition-all ml-0.5"
                        title="Open in Editor"
                      >
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {isModalOpen && <CreateProjectModal onClose={() => setIsModalOpen(false)} />}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!projectToDelete}
        title="Delete Architecture?"
        message={`Are you sure you want to permanently delete "${projectToDelete?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        cancelLabel="Keep Project"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setProjectToDelete(null)}
      />

      {/* Rename Dialog */}
      {projectToRename && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#11131a] border border-slate-200 dark:border-[#1e2330] rounded-xl p-5 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 mb-1">Rename Architecture</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-500 mb-4">Enter a new name for this workspace</p>
            <form onSubmit={handleRenameSubmit}>
              <Input
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="Project name"
                autoFocus
                className="bg-slate-50 dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-xs h-8 text-slate-900 dark:text-zinc-100 mb-4"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setProjectToRename(null)}
                  disabled={isRenaming}
                  className="text-xs h-8 text-slate-600 dark:text-zinc-400"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isRenaming || !renameValue.trim()}
                  isLoading={isRenaming}
                  className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 text-xs h-8 px-4 font-semibold"
                >
                  Save
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
