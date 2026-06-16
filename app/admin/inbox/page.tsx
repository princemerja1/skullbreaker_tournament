import { createClient } from "@/lib/supabase/server";
import { Mail, CheckCircle2, MessageSquare, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminInboxPage() {
  const supabase = await createClient();

  const { data: messages } = await supabase
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Support Inbox</h1>
          <p className="text-zinc-400 font-sans mt-2 text-sm">Manage incoming queries and support tickets.</p>
        </div>
      </div>

      <div className="glass-card rounded-xl border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
              <tr>
                <th className="px-6 py-4">Sender</th>
                <th className="px-6 py-4">Subject</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
              {messages && messages.length > 0 ? (
                messages.map((msg) => (
                  <tr key={msg.id} className="hover:bg-zinc-900/40 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-white uppercase tracking-wider">{msg.name}</div>
                      <div className="text-xs text-brand font-mono mt-1">{msg.email}</div>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <div className="text-white font-bold truncate">{msg.subject}</div>
                      <div className="text-zinc-500 text-xs truncate mt-1">{msg.message}</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border rounded-full ${
                        msg.status === 'resolved' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                        msg.status === 'read' ? 'bg-zinc-800 text-zinc-300 border-zinc-700' :
                        'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                      }`}>
                        {msg.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                      {formatDateTime(msg.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-brand">
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center text-zinc-500">
                    <Mail className="h-8 w-8 mx-auto mb-4 opacity-50" />
                    <p className="font-sans">No messages in your inbox.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
