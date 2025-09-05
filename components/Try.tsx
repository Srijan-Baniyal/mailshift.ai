"use client";

import { createBlogAction } from "../actions/blogs/InsertBlog";
import { useState } from "react";

export default function Try() {
  const [blogs, setBlogs] = useState<any[]>([]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    try {
      const result = await createBlogAction(formData);
      if (result?.success) {
        // Add the new blog to the state
        setBlogs(prev => [...prev, result.data]);
        alert("Blog created successfully!");
        // Clear the form
        e.currentTarget.reset();
      }
    } catch (error) {
      alert("Error creating blog: " + (error as Error).message);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Blogs</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          name="heading"
          placeholder="Blog heading"
          className="border p-2 w-full"
        />
        <textarea
          name="excerpt"
          placeholder="Blog excerpt (optional - will auto-generate if empty)"
          className="border p-2 w-full h-20"
        />
        <textarea
          name="body"
          placeholder="Blog body"
          className="border p-2 w-full h-32"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Add Blog
        </button>
      </form>

      {/* Blog List */}
      <div className="space-y-4">
        {blogs.length === 0 ? (
          <p className="text-gray-500">No blogs yet. Create your first blog above!</p>
        ) : (
          blogs.map((blog: any) => (
          <div key={blog.id} className="border p-4 rounded">
            <h2 className="text-xl font-semibold">{blog.heading}</h2>
            <p className="text-gray-600">{blog.excerpt}</p>
            <p className="mt-2">{blog.body}</p>
            <div className="flex items-center gap-2 mt-4">
              {blog.authorImage && (
                <img
                  src={blog.authorImage}
                  alt={blog.author}
                  className="w-8 h-8 rounded-full"
                />
              )}
              <span className="text-sm text-gray-700">{blog.author}</span>
            </div>
          </div>
          ))
        )}
      </div>
    </div>
  );
}
