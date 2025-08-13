export default function Header() {
  return (
    <header className="bg-white shadow px-6 py-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-green-600">SmartSoilBuilder</h1>
      <nav className="space-x-6">
        <a href="#" className="text-gray-700 hover:text-green-600">Home</a>
        <a href="#features" className="text-gray-700 hover:text-green-600">Features</a>
        <a href="#contact" className="text-gray-700 hover:text-green-600">Contact</a>
        <a href="/login" className="text-green-600 font-medium">Login</a>
      </nav>
    </header>
  );
}
