
-- Role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user', 'ranking');

-- Clinics table
CREATE TABLE public.clinics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Minha Clínica',
  about text DEFAULT '',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;

-- Profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  clinic_id uuid REFERENCES public.clinics(id) ON DELETE CASCADE,
  full_name text DEFAULT '',
  avatar_url text DEFAULT '',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles table
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  clinic_id uuid REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Patients table
CREATE TABLE public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text DEFAULT '',
  phone text DEFAULT '',
  birthday text DEFAULT '',
  last_procedure text DEFAULT '',
  last_visit_date text DEFAULT '',
  payment_type text DEFAULT 'particular',
  notes text DEFAULT '',
  status text DEFAULT 'novo',
  classification text,
  priority_score integer DEFAULT 0,
  ai_analysis text,
  ai_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- Conversions tracking for ranking
CREATE TABLE public.patient_conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  patient_id uuid REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  converted_at timestamptz DEFAULT now()
);
ALTER TABLE public.patient_conversions ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Get user's clinic_id
CREATE OR REPLACE FUNCTION public.get_user_clinic_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT clinic_id FROM public.profiles WHERE id = _user_id
$$;

-- Trigger to create clinic + profile + admin role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_clinic_id uuid;
BEGIN
  INSERT INTO public.clinics (name) VALUES ('Minha Clínica') RETURNING id INTO new_clinic_id;
  INSERT INTO public.profiles (id, clinic_id, full_name)
    VALUES (NEW.id, new_clinic_id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  INSERT INTO public.user_roles (user_id, clinic_id, role)
    VALUES (NEW.id, new_clinic_id, 'admin');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS Policies

-- Clinics
CREATE POLICY "Users can view own clinic" ON public.clinics
  FOR SELECT TO authenticated
  USING (id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Admins can update own clinic" ON public.clinics
  FOR UPDATE TO authenticated
  USING (id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE POLICY "Users can view clinic profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- User roles
CREATE POLICY "Users can view clinic roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Admins can insert clinic roles" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (clinic_id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update clinic roles" ON public.user_roles
  FOR UPDATE TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (clinic_id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete clinic roles" ON public.user_roles
  FOR DELETE TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- Patients
CREATE POLICY "Clinic members can view patients" ON public.patients
  FOR SELECT TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Clinic members can insert patients" ON public.patients
  FOR INSERT TO authenticated
  WITH CHECK (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Clinic members can update patients" ON public.patients
  FOR UPDATE TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Admins can delete patients" ON public.patients
  FOR DELETE TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- Conversions
CREATE POLICY "Clinic members can view conversions" ON public.patient_conversions
  FOR SELECT TO authenticated
  USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Clinic members can insert conversions" ON public.patient_conversions
  FOR INSERT TO authenticated
  WITH CHECK (clinic_id = public.get_user_clinic_id(auth.uid()));
