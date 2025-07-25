export const Header: React.FC = () => {
  return (
    <header className="fixed top-0 left-0 right-0 bg-white shadow-sm z-50 h-16">
      <div className="flex items-center justify-between h-full px-6">
        <div className="flex items-center">
          <h1 className="text-xl font-bold text-gray-800">ZKGenomics</h1>
        </div>
        <div className="flex items-center space-x-4">
          {/* Additional header content can go here */}
        </div>
      </div>
    </header>
  );
}; 