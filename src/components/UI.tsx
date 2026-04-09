import { useGameStore } from '../store/gameStore';
import { Coins, Leaf, FlaskConical, Droplet } from 'lucide-react';

export default function UI() {
  const resources = useGameStore((state) => state.resources);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);
  const maxCarry = useGameStore((state) => state.maxCarry);

  return (
    <div className="absolute top-0 left-0 w-full p-4 z-10 pointer-events-none flex flex-col gap-4">
      <div className="flex justify-between items-start">
        {/* Top Bar */}
        <div className="flex gap-4 bg-gray-900/80 p-2 rounded-lg border border-gray-700 pointer-events-auto">
          {/* Avatar / Level */}
          <div className="flex items-center gap-2 pr-4 border-r border-gray-700">
            <div className="w-12 h-12 bg-gray-800 rounded flex items-center justify-center border border-gray-600 relative">
              <span className="text-2xl">🦹</span>
              <div className="absolute -bottom-2 -right-2 bg-blue-600 text-white text-xs px-1 rounded">1</div>
            </div>
          </div>

          {/* Resources */}
          <div className="flex items-center gap-6 px-2">
            <ResourceItem icon={<Coins size={18} className="text-yellow-500" />} value={resources.coins} />
            <ResourceItem icon={<Leaf size={18} className="text-green-500" />} value={resources.plants} />
            <ResourceItem icon={<Droplet size={18} className="text-blue-500" />} value={resources.water} />
            <ResourceItem icon={<FlaskConical size={18} className="text-purple-500" />} value={resources.potions} />
          </div>
        </div>
      </div>

      {/* Carried Resources Info */}
      <div className="bg-gray-900/80 p-3 rounded-xl border border-gray-700 shadow-lg backdrop-blur-sm flex flex-col items-start w-fit pointer-events-auto">
        <span className="text-gray-400 text-xs font-bold mb-1">CARRYING</span>
        <div className="flex items-center gap-2 text-xl">
          {carriedType === 'coins' && <Coins className="text-yellow-500" />}
          {carriedType === 'plants' && <Leaf className="text-green-500" />}
          {carriedType === 'potions' && <FlaskConical className="text-purple-500" />}
          {carriedType === 'water' && <Droplet className="text-blue-500" />}
          {!carriedType && <span className="text-gray-500">Empty</span>}
          {carriedType && <span className="text-white">{carriedAmount} / {maxCarry}</span>}
        </div>
      </div>
    </div>
  );
}

function ResourceItem({ icon, value }: { icon: React.ReactNode; value: number }) {
  return (
    <div className="flex items-center gap-2 text-white font-bold text-lg">
      {icon}
      <span>{formatNumber(value)}</span>
    </div>
  );
}

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}
