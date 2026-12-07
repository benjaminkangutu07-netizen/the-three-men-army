const SUPABASE_URL = "https://iiolzfbaebekuowbsohd.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_mZy80Kx_oZnC5fV-gOem7Q__cpG-Yub";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Supabase connected successfully!");