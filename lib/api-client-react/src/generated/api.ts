
import {
  useMutation,
  useQuery
} from '@tanstack/react-query';
import type {
  MutationFunction,
  QueryFunction,
  QueryKey,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult
} from '@tanstack/react-query';

import type {
  Appointment,
  AppointmentInput,
  AppointmentUpdate,
  AuthResponse,
  ChatMessage,
  CurrentUser,
  DoctorChatMessage,
  DoctorDashboardSummary,
  DoctorProfile,
  DoctorProfileUpdate,
  DoctorPublic,
  DoctorRegisterInput,
  EmergencyAlert,
  ErrorResponse,
  HealthLog,
  HealthLogInput,
  HealthReport,
  HealthStatus,
  LoginInput,
  PatientDashboardSummary,
  PatientProfile,
  PatientProfileUpdate,
  PatientRegisterInput,
  PatientSummary,
  PrescriptionRequest,
  PrescriptionResponse,
  SendMessageBody,
  SymptomAnalysis,
  SymptomInput,
  UnreadCountResponse,
  VoiceNotesRequest,
  VoiceNotesResponse
} from './api.schemas';

import { customFetch } from '../custom-fetch';
import type { ErrorType , BodyType } from '../custom-fetch';

type AwaitedInput<T> = PromiseLike<T> | T;

      type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];



export const getHealthCheckUrl = () => {




  return `/api/healthz`
}

/**
 * @summary Health check
 */
export const healthCheck = async ( options?: RequestInit): Promise<HealthStatus> => {

  return customFetch<HealthStatus>(getHealthCheckUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getHealthCheckQueryKey = () => {
    return [
    `/api/healthz`
    ] as const;
    }


export const getHealthCheckQueryOptions = <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getHealthCheckQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof healthCheck>>> = ({ signal }) => healthCheck({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & { queryKey: QueryKey }
}

export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>
export type HealthCheckQueryError = ErrorType<unknown>


/**
 * @summary Health check
 */

export function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getHealthCheckQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getRegisterPatientUrl = () => {




  return `/api/auth/patient/register`
}

/**
 * @summary Register a new patient
 */
export const registerPatient = async (patientRegisterInput: PatientRegisterInput, options?: RequestInit): Promise<AuthResponse> => {

  return customFetch<AuthResponse>(getRegisterPatientUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      patientRegisterInput,)
  }
);}




export const getRegisterPatientMutationOptions = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof registerPatient>>, TError,{data: BodyType<PatientRegisterInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof registerPatient>>, TError,{data: BodyType<PatientRegisterInput>}, TContext> => {

const mutationKey = ['registerPatient'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof registerPatient>>, {data: BodyType<PatientRegisterInput>}> = (props) => {
          const {data} = props ?? {};

          return  registerPatient(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type RegisterPatientMutationResult = NonNullable<Awaited<ReturnType<typeof registerPatient>>>
    export type RegisterPatientMutationBody = BodyType<PatientRegisterInput>
    export type RegisterPatientMutationError = ErrorType<ErrorResponse>

    /**
 * @summary Register a new patient
 */
export const useRegisterPatient = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof registerPatient>>, TError,{data: BodyType<PatientRegisterInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof registerPatient>>,
        TError,
        {data: BodyType<PatientRegisterInput>},
        TContext
      > => {
      return useMutation(getRegisterPatientMutationOptions(options));
    }

export const getLoginPatientUrl = () => {




  return `/api/auth/patient/login`
}

/**
 * @summary Patient login
 */
export const loginPatient = async (loginInput: LoginInput, options?: RequestInit): Promise<AuthResponse> => {

  return customFetch<AuthResponse>(getLoginPatientUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      loginInput,)
  }
);}




export const getLoginPatientMutationOptions = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof loginPatient>>, TError,{data: BodyType<LoginInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof loginPatient>>, TError,{data: BodyType<LoginInput>}, TContext> => {

const mutationKey = ['loginPatient'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof loginPatient>>, {data: BodyType<LoginInput>}> = (props) => {
          const {data} = props ?? {};

          return  loginPatient(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type LoginPatientMutationResult = NonNullable<Awaited<ReturnType<typeof loginPatient>>>
    export type LoginPatientMutationBody = BodyType<LoginInput>
    export type LoginPatientMutationError = ErrorType<ErrorResponse>

    /**
 * @summary Patient login
 */
export const useLoginPatient = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof loginPatient>>, TError,{data: BodyType<LoginInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof loginPatient>>,
        TError,
        {data: BodyType<LoginInput>},
        TContext
      > => {
      return useMutation(getLoginPatientMutationOptions(options));
    }

export const getRegisterDoctorUrl = () => {




  return `/api/auth/doctor/register`
}

/**
 * @summary Register a new doctor
 */
export const registerDoctor = async (doctorRegisterInput: DoctorRegisterInput, options?: RequestInit): Promise<AuthResponse> => {

  return customFetch<AuthResponse>(getRegisterDoctorUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      doctorRegisterInput,)
  }
);}




export const getRegisterDoctorMutationOptions = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof registerDoctor>>, TError,{data: BodyType<DoctorRegisterInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof registerDoctor>>, TError,{data: BodyType<DoctorRegisterInput>}, TContext> => {

const mutationKey = ['registerDoctor'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof registerDoctor>>, {data: BodyType<DoctorRegisterInput>}> = (props) => {
          const {data} = props ?? {};

          return  registerDoctor(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type RegisterDoctorMutationResult = NonNullable<Awaited<ReturnType<typeof registerDoctor>>>
    export type RegisterDoctorMutationBody = BodyType<DoctorRegisterInput>
    export type RegisterDoctorMutationError = ErrorType<ErrorResponse>

    /**
 * @summary Register a new doctor
 */
export const useRegisterDoctor = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof registerDoctor>>, TError,{data: BodyType<DoctorRegisterInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof registerDoctor>>,
        TError,
        {data: BodyType<DoctorRegisterInput>},
        TContext
      > => {
      return useMutation(getRegisterDoctorMutationOptions(options));
    }

export const getLoginDoctorUrl = () => {




  return `/api/auth/doctor/login`
}

/**
 * @summary Doctor login
 */
export const loginDoctor = async (loginInput: LoginInput, options?: RequestInit): Promise<AuthResponse> => {

  return customFetch<AuthResponse>(getLoginDoctorUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      loginInput,)
  }
);}




export const getLoginDoctorMutationOptions = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof loginDoctor>>, TError,{data: BodyType<LoginInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof loginDoctor>>, TError,{data: BodyType<LoginInput>}, TContext> => {

const mutationKey = ['loginDoctor'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof loginDoctor>>, {data: BodyType<LoginInput>}> = (props) => {
          const {data} = props ?? {};

          return  loginDoctor(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type LoginDoctorMutationResult = NonNullable<Awaited<ReturnType<typeof loginDoctor>>>
    export type LoginDoctorMutationBody = BodyType<LoginInput>
    export type LoginDoctorMutationError = ErrorType<ErrorResponse>

    /**
 * @summary Doctor login
 */
export const useLoginDoctor = <TError = ErrorType<ErrorResponse>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof loginDoctor>>, TError,{data: BodyType<LoginInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof loginDoctor>>,
        TError,
        {data: BodyType<LoginInput>},
        TContext
      > => {
      return useMutation(getLoginDoctorMutationOptions(options));
    }

export const getGetCurrentUserUrl = () => {




  return `/api/auth/me`
}

/**
 * @summary Get current authenticated user
 */
export const getCurrentUser = async ( options?: RequestInit): Promise<CurrentUser> => {

  return customFetch<CurrentUser>(getGetCurrentUserUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetCurrentUserQueryKey = () => {
    return [
    `/api/auth/me`
    ] as const;
    }


export const getGetCurrentUserQueryOptions = <TData = Awaited<ReturnType<typeof getCurrentUser>>, TError = ErrorType<ErrorResponse>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getCurrentUser>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetCurrentUserQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getCurrentUser>>> = ({ signal }) => getCurrentUser({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getCurrentUser>>, TError, TData> & { queryKey: QueryKey }
}

export type GetCurrentUserQueryResult = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
export type GetCurrentUserQueryError = ErrorType<ErrorResponse>


/**
 * @summary Get current authenticated user
 */

export function useGetCurrentUser<TData = Awaited<ReturnType<typeof getCurrentUser>>, TError = ErrorType<ErrorResponse>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getCurrentUser>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetCurrentUserQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getGetPatientProfileUrl = () => {




  return `/api/patients/profile`
}

/**
 * @summary Get patient profile
 */
export const getPatientProfile = async ( options?: RequestInit): Promise<PatientProfile> => {

  return customFetch<PatientProfile>(getGetPatientProfileUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPatientProfileQueryKey = () => {
    return [
    `/api/patients/profile`
    ] as const;
    }


export const getGetPatientProfileQueryOptions = <TData = Awaited<ReturnType<typeof getPatientProfile>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getPatientProfile>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPatientProfileQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPatientProfile>>> = ({ signal }) => getPatientProfile({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPatientProfile>>, TError, TData> & { queryKey: QueryKey }
}

export type GetPatientProfileQueryResult = NonNullable<Awaited<ReturnType<typeof getPatientProfile>>>
export type GetPatientProfileQueryError = ErrorType<unknown>


/**
 * @summary Get patient profile
 */

export function useGetPatientProfile<TData = Awaited<ReturnType<typeof getPatientProfile>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getPatientProfile>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetPatientProfileQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getUpdatePatientProfileUrl = () => {




  return `/api/patients/profile`
}

/**
 * @summary Update patient profile
 */
export const updatePatientProfile = async (patientProfileUpdate: PatientProfileUpdate, options?: RequestInit): Promise<PatientProfile> => {

  return customFetch<PatientProfile>(getUpdatePatientProfileUrl(),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      patientProfileUpdate,)
  }
);}




export const getUpdatePatientProfileMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updatePatientProfile>>, TError,{data: BodyType<PatientProfileUpdate>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof updatePatientProfile>>, TError,{data: BodyType<PatientProfileUpdate>}, TContext> => {

const mutationKey = ['updatePatientProfile'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof updatePatientProfile>>, {data: BodyType<PatientProfileUpdate>}> = (props) => {
          const {data} = props ?? {};

          return  updatePatientProfile(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UpdatePatientProfileMutationResult = NonNullable<Awaited<ReturnType<typeof updatePatientProfile>>>
    export type UpdatePatientProfileMutationBody = BodyType<PatientProfileUpdate>
    export type UpdatePatientProfileMutationError = ErrorType<unknown>

    /**
 * @summary Update patient profile
 */
export const useUpdatePatientProfile = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updatePatientProfile>>, TError,{data: BodyType<PatientProfileUpdate>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof updatePatientProfile>>,
        TError,
        {data: BodyType<PatientProfileUpdate>},
        TContext
      > => {
      return useMutation(getUpdatePatientProfileMutationOptions(options));
    }

export const getGetHealthLogsUrl = () => {




  return `/api/health-logs`
}

/**
 * @summary Get health logs for authenticated patient
 */
export const getHealthLogs = async ( options?: RequestInit): Promise<HealthLog[]> => {

  return customFetch<HealthLog[]>(getGetHealthLogsUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetHealthLogsQueryKey = () => {
    return [
    `/api/health-logs`
    ] as const;
    }


export const getGetHealthLogsQueryOptions = <TData = Awaited<ReturnType<typeof getHealthLogs>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getHealthLogs>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetHealthLogsQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getHealthLogs>>> = ({ signal }) => getHealthLogs({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getHealthLogs>>, TError, TData> & { queryKey: QueryKey }
}

export type GetHealthLogsQueryResult = NonNullable<Awaited<ReturnType<typeof getHealthLogs>>>
export type GetHealthLogsQueryError = ErrorType<unknown>


/**
 * @summary Get health logs for authenticated patient
 */

export function useGetHealthLogs<TData = Awaited<ReturnType<typeof getHealthLogs>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getHealthLogs>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetHealthLogsQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getCreateHealthLogUrl = () => {




  return `/api/health-logs`
}

/**
 * @summary Create a health log entry
 */
export const createHealthLog = async (healthLogInput: HealthLogInput, options?: RequestInit): Promise<HealthLog> => {

  return customFetch<HealthLog>(getCreateHealthLogUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      healthLogInput,)
  }
);}




export const getCreateHealthLogMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createHealthLog>>, TError,{data: BodyType<HealthLogInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createHealthLog>>, TError,{data: BodyType<HealthLogInput>}, TContext> => {

const mutationKey = ['createHealthLog'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createHealthLog>>, {data: BodyType<HealthLogInput>}> = (props) => {
          const {data} = props ?? {};

          return  createHealthLog(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateHealthLogMutationResult = NonNullable<Awaited<ReturnType<typeof createHealthLog>>>
    export type CreateHealthLogMutationBody = BodyType<HealthLogInput>
    export type CreateHealthLogMutationError = ErrorType<unknown>

    /**
 * @summary Create a health log entry
 */
export const useCreateHealthLog = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createHealthLog>>, TError,{data: BodyType<HealthLogInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof createHealthLog>>,
        TError,
        {data: BodyType<HealthLogInput>},
        TContext
      > => {
      return useMutation(getCreateHealthLogMutationOptions(options));
    }

export const getGetLatestHealthLogUrl = () => {




  return `/api/health-logs/latest`
}

/**
 * @summary Get the most recent health log entry
 */
export const getLatestHealthLog = async ( options?: RequestInit): Promise<HealthLog> => {

  return customFetch<HealthLog>(getGetLatestHealthLogUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetLatestHealthLogQueryKey = () => {
    return [
    `/api/health-logs/latest`
    ] as const;
    }


export const getGetLatestHealthLogQueryOptions = <TData = Awaited<ReturnType<typeof getLatestHealthLog>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getLatestHealthLog>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetLatestHealthLogQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getLatestHealthLog>>> = ({ signal }) => getLatestHealthLog({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getLatestHealthLog>>, TError, TData> & { queryKey: QueryKey }
}

export type GetLatestHealthLogQueryResult = NonNullable<Awaited<ReturnType<typeof getLatestHealthLog>>>
export type GetLatestHealthLogQueryError = ErrorType<unknown>


/**
 * @summary Get the most recent health log entry
 */

export function useGetLatestHealthLog<TData = Awaited<ReturnType<typeof getLatestHealthLog>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getLatestHealthLog>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetLatestHealthLogQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getGetAppointmentsUrl = () => {




  return `/api/appointments`
}

/**
 * @summary Get appointments for current user
 */
export const getAppointments = async ( options?: RequestInit): Promise<Appointment[]> => {

  return customFetch<Appointment[]>(getGetAppointmentsUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetAppointmentsQueryKey = () => {
    return [
    `/api/appointments`
    ] as const;
    }


export const getGetAppointmentsQueryOptions = <TData = Awaited<ReturnType<typeof getAppointments>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getAppointments>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetAppointmentsQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getAppointments>>> = ({ signal }) => getAppointments({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getAppointments>>, TError, TData> & { queryKey: QueryKey }
}

export type GetAppointmentsQueryResult = NonNullable<Awaited<ReturnType<typeof getAppointments>>>
export type GetAppointmentsQueryError = ErrorType<unknown>


/**
 * @summary Get appointments for current user
 */

export function useGetAppointments<TData = Awaited<ReturnType<typeof getAppointments>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getAppointments>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetAppointmentsQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getCreateAppointmentUrl = () => {




  return `/api/appointments`
}

/**
 * @summary Book an appointment
 */
export const createAppointment = async (appointmentInput: AppointmentInput, options?: RequestInit): Promise<Appointment> => {

  return customFetch<Appointment>(getCreateAppointmentUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      appointmentInput,)
  }
);}




export const getCreateAppointmentMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createAppointment>>, TError,{data: BodyType<AppointmentInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createAppointment>>, TError,{data: BodyType<AppointmentInput>}, TContext> => {

const mutationKey = ['createAppointment'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createAppointment>>, {data: BodyType<AppointmentInput>}> = (props) => {
          const {data} = props ?? {};

          return  createAppointment(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateAppointmentMutationResult = NonNullable<Awaited<ReturnType<typeof createAppointment>>>
    export type CreateAppointmentMutationBody = BodyType<AppointmentInput>
    export type CreateAppointmentMutationError = ErrorType<unknown>

    /**
 * @summary Book an appointment
 */
export const useCreateAppointment = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createAppointment>>, TError,{data: BodyType<AppointmentInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof createAppointment>>,
        TError,
        {data: BodyType<AppointmentInput>},
        TContext
      > => {
      return useMutation(getCreateAppointmentMutationOptions(options));
    }

export const getUpdateAppointmentUrl = (id: number,) => {




  return `/api/appointments/${id}`
}

/**
 * @summary Update appointment status
 */
export const updateAppointment = async (id: number,
    appointmentUpdate: AppointmentUpdate, options?: RequestInit): Promise<Appointment> => {

  return customFetch<Appointment>(getUpdateAppointmentUrl(id),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      appointmentUpdate,)
  }
);}




export const getUpdateAppointmentMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateAppointment>>, TError,{id: number;data: BodyType<AppointmentUpdate>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof updateAppointment>>, TError,{id: number;data: BodyType<AppointmentUpdate>}, TContext> => {

const mutationKey = ['updateAppointment'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof updateAppointment>>, {id: number;data: BodyType<AppointmentUpdate>}> = (props) => {
          const {id,data} = props ?? {};

          return  updateAppointment(id,data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UpdateAppointmentMutationResult = NonNullable<Awaited<ReturnType<typeof updateAppointment>>>
    export type UpdateAppointmentMutationBody = BodyType<AppointmentUpdate>
    export type UpdateAppointmentMutationError = ErrorType<unknown>

    /**
 * @summary Update appointment status
 */
export const useUpdateAppointment = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateAppointment>>, TError,{id: number;data: BodyType<AppointmentUpdate>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof updateAppointment>>,
        TError,
        {id: number;data: BodyType<AppointmentUpdate>},
        TContext
      > => {
      return useMutation(getUpdateAppointmentMutationOptions(options));
    }

export const getDeleteAppointmentUrl = (id: number,) => {




  return `/api/appointments/${id}`
}

/**
 * @summary Cancel appointment
 */
export const deleteAppointment = async (id: number, options?: RequestInit): Promise<void> => {

  return customFetch<void>(getDeleteAppointmentUrl(id),
  {
    ...options,
    method: 'DELETE'


  }
);}




export const getDeleteAppointmentMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteAppointment>>, TError,{id: number}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof deleteAppointment>>, TError,{id: number}, TContext> => {

const mutationKey = ['deleteAppointment'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteAppointment>>, {id: number}> = (props) => {
          const {id} = props ?? {};

          return  deleteAppointment(id,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type DeleteAppointmentMutationResult = NonNullable<Awaited<ReturnType<typeof deleteAppointment>>>

    export type DeleteAppointmentMutationError = ErrorType<unknown>

    /**
 * @summary Cancel appointment
 */
export const useDeleteAppointment = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof deleteAppointment>>, TError,{id: number}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof deleteAppointment>>,
        TError,
        {id: number},
        TContext
      > => {
      return useMutation(getDeleteAppointmentMutationOptions(options));
    }

export const getAnalyzeSymptomsUrl = () => {




  return `/api/ai/analyze-symptoms`
}

/**
 * @summary Analyze symptoms using Groq AI
 */
export const analyzeSymptoms = async (symptomInput: SymptomInput, options?: RequestInit): Promise<SymptomAnalysis> => {

  return customFetch<SymptomAnalysis>(getAnalyzeSymptomsUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      symptomInput,)
  }
);}




export const getAnalyzeSymptomsMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof analyzeSymptoms>>, TError,{data: BodyType<SymptomInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof analyzeSymptoms>>, TError,{data: BodyType<SymptomInput>}, TContext> => {

const mutationKey = ['analyzeSymptoms'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof analyzeSymptoms>>, {data: BodyType<SymptomInput>}> = (props) => {
          const {data} = props ?? {};

          return  analyzeSymptoms(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type AnalyzeSymptomsMutationResult = NonNullable<Awaited<ReturnType<typeof analyzeSymptoms>>>
    export type AnalyzeSymptomsMutationBody = BodyType<SymptomInput>
    export type AnalyzeSymptomsMutationError = ErrorType<unknown>

    /**
 * @summary Analyze symptoms using Groq AI
 */
export const useAnalyzeSymptoms = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof analyzeSymptoms>>, TError,{data: BodyType<SymptomInput>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof analyzeSymptoms>>,
        TError,
        {data: BodyType<SymptomInput>},
        TContext
      > => {
      return useMutation(getAnalyzeSymptomsMutationOptions(options));
    }

export const getGetChatHistoryUrl = () => {




  return `/api/ai/chat-history`
}

/**
 * @summary Get AI chat history for current patient
 */
export const getChatHistory = async ( options?: RequestInit): Promise<ChatMessage[]> => {

  return customFetch<ChatMessage[]>(getGetChatHistoryUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetChatHistoryQueryKey = () => {
    return [
    `/api/ai/chat-history`
    ] as const;
    }


export const getGetChatHistoryQueryOptions = <TData = Awaited<ReturnType<typeof getChatHistory>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getChatHistory>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetChatHistoryQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getChatHistory>>> = ({ signal }) => getChatHistory({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getChatHistory>>, TError, TData> & { queryKey: QueryKey }
}

export type GetChatHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getChatHistory>>>
export type GetChatHistoryQueryError = ErrorType<unknown>


/**
 * @summary Get AI chat history for current patient
 */

export function useGetChatHistory<TData = Awaited<ReturnType<typeof getChatHistory>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getChatHistory>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetChatHistoryQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getClearChatHistoryUrl = () => {




  return `/api/ai/chat-history`
}

/**
 * @summary Clear AI chat history
 */
export const clearChatHistory = async ( options?: RequestInit): Promise<void> => {

  return customFetch<void>(getClearChatHistoryUrl(),
  {
    ...options,
    method: 'DELETE'


  }
);}




export const getClearChatHistoryMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof clearChatHistory>>, TError,void, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof clearChatHistory>>, TError,void, TContext> => {

const mutationKey = ['clearChatHistory'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof clearChatHistory>>, void> = () => {


          return  clearChatHistory(requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type ClearChatHistoryMutationResult = NonNullable<Awaited<ReturnType<typeof clearChatHistory>>>

    export type ClearChatHistoryMutationError = ErrorType<unknown>

    /**
 * @summary Clear AI chat history
 */
export const useClearChatHistory = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof clearChatHistory>>, TError,void, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof clearChatHistory>>,
        TError,
        void,
        TContext
      > => {
      return useMutation(getClearChatHistoryMutationOptions(options));
    }

export const getGetPatientDashboardSummaryUrl = () => {




  return `/api/dashboard/patient-summary`
}

/**
 * @summary Get patient dashboard summary stats
 */
export const getPatientDashboardSummary = async ( options?: RequestInit): Promise<PatientDashboardSummary> => {

  return customFetch<PatientDashboardSummary>(getGetPatientDashboardSummaryUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetPatientDashboardSummaryQueryKey = () => {
    return [
    `/api/dashboard/patient-summary`
    ] as const;
    }


export const getGetPatientDashboardSummaryQueryOptions = <TData = Awaited<ReturnType<typeof getPatientDashboardSummary>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getPatientDashboardSummary>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetPatientDashboardSummaryQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getPatientDashboardSummary>>> = ({ signal }) => getPatientDashboardSummary({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getPatientDashboardSummary>>, TError, TData> & { queryKey: QueryKey }
}

export type GetPatientDashboardSummaryQueryResult = NonNullable<Awaited<ReturnType<typeof getPatientDashboardSummary>>>
export type GetPatientDashboardSummaryQueryError = ErrorType<unknown>


/**
 * @summary Get patient dashboard summary stats
 */

export function useGetPatientDashboardSummary<TData = Awaited<ReturnType<typeof getPatientDashboardSummary>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getPatientDashboardSummary>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetPatientDashboardSummaryQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getGetDoctorDashboardSummaryUrl = () => {




  return `/api/dashboard/doctor-summary`
}

/**
 * @summary Get doctor dashboard summary
 */
export const getDoctorDashboardSummary = async ( options?: RequestInit): Promise<DoctorDashboardSummary> => {

  return customFetch<DoctorDashboardSummary>(getGetDoctorDashboardSummaryUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetDoctorDashboardSummaryQueryKey = () => {
    return [
    `/api/dashboard/doctor-summary`
    ] as const;
    }


export const getGetDoctorDashboardSummaryQueryOptions = <TData = Awaited<ReturnType<typeof getDoctorDashboardSummary>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorDashboardSummary>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetDoctorDashboardSummaryQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getDoctorDashboardSummary>>> = ({ signal }) => getDoctorDashboardSummary({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getDoctorDashboardSummary>>, TError, TData> & { queryKey: QueryKey }
}

export type GetDoctorDashboardSummaryQueryResult = NonNullable<Awaited<ReturnType<typeof getDoctorDashboardSummary>>>
export type GetDoctorDashboardSummaryQueryError = ErrorType<unknown>


/**
 * @summary Get doctor dashboard summary
 */

export function useGetDoctorDashboardSummary<TData = Awaited<ReturnType<typeof getDoctorDashboardSummary>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorDashboardSummary>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetDoctorDashboardSummaryQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getListDoctorsUrl = () => {




  return `/api/doctors/list`
}

/**
 * @summary Get all registered doctors (for patient booking)
 */
export const listDoctors = async ( options?: RequestInit): Promise<DoctorPublic[]> => {

  return customFetch<DoctorPublic[]>(getListDoctorsUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getListDoctorsQueryKey = () => {
    return [
    `/api/doctors/list`
    ] as const;
    }


export const getListDoctorsQueryOptions = <TData = Awaited<ReturnType<typeof listDoctors>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof listDoctors>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getListDoctorsQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof listDoctors>>> = ({ signal }) => listDoctors({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof listDoctors>>, TError, TData> & { queryKey: QueryKey }
}

export type ListDoctorsQueryResult = NonNullable<Awaited<ReturnType<typeof listDoctors>>>
export type ListDoctorsQueryError = ErrorType<unknown>


/**
 * @summary Get all registered doctors (for patient booking)
 */

export function useListDoctors<TData = Awaited<ReturnType<typeof listDoctors>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof listDoctors>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getListDoctorsQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getGetDoctorPatientsUrl = () => {




  return `/api/doctors/patients`
}

/**
 * @summary Get all patients for a doctor
 */
export const getDoctorPatients = async ( options?: RequestInit): Promise<PatientSummary[]> => {

  return customFetch<PatientSummary[]>(getGetDoctorPatientsUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetDoctorPatientsQueryKey = () => {
    return [
    `/api/doctors/patients`
    ] as const;
    }


export const getGetDoctorPatientsQueryOptions = <TData = Awaited<ReturnType<typeof getDoctorPatients>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorPatients>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetDoctorPatientsQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getDoctorPatients>>> = ({ signal }) => getDoctorPatients({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getDoctorPatients>>, TError, TData> & { queryKey: QueryKey }
}

export type GetDoctorPatientsQueryResult = NonNullable<Awaited<ReturnType<typeof getDoctorPatients>>>
export type GetDoctorPatientsQueryError = ErrorType<unknown>


/**
 * @summary Get all patients for a doctor
 */

export function useGetDoctorPatients<TData = Awaited<ReturnType<typeof getDoctorPatients>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorPatients>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetDoctorPatientsQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getGetDoctorProfileUrl = () => {




  return `/api/doctors/profile`
}

/**
 * @summary Get doctor profile
 */
export const getDoctorProfile = async ( options?: RequestInit): Promise<DoctorProfile> => {

  return customFetch<DoctorProfile>(getGetDoctorProfileUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetDoctorProfileQueryKey = () => {
    return [
    `/api/doctors/profile`
    ] as const;
    }


export const getGetDoctorProfileQueryOptions = <TData = Awaited<ReturnType<typeof getDoctorProfile>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorProfile>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetDoctorProfileQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getDoctorProfile>>> = ({ signal }) => getDoctorProfile({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getDoctorProfile>>, TError, TData> & { queryKey: QueryKey }
}

export type GetDoctorProfileQueryResult = NonNullable<Awaited<ReturnType<typeof getDoctorProfile>>>
export type GetDoctorProfileQueryError = ErrorType<unknown>


/**
 * @summary Get doctor profile
 */

export function useGetDoctorProfile<TData = Awaited<ReturnType<typeof getDoctorProfile>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorProfile>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetDoctorProfileQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getUpdateDoctorProfileUrl = () => {




  return `/api/doctors/profile`
}

/**
 * @summary Update doctor profile
 */
export const updateDoctorProfile = async (doctorProfileUpdate: DoctorProfileUpdate, options?: RequestInit): Promise<DoctorProfile> => {

  return customFetch<DoctorProfile>(getUpdateDoctorProfileUrl(),
  {
    ...options,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      doctorProfileUpdate,)
  }
);}




export const getUpdateDoctorProfileMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateDoctorProfile>>, TError,{data: BodyType<DoctorProfileUpdate>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof updateDoctorProfile>>, TError,{data: BodyType<DoctorProfileUpdate>}, TContext> => {

const mutationKey = ['updateDoctorProfile'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof updateDoctorProfile>>, {data: BodyType<DoctorProfileUpdate>}> = (props) => {
          const {data} = props ?? {};

          return  updateDoctorProfile(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UpdateDoctorProfileMutationResult = NonNullable<Awaited<ReturnType<typeof updateDoctorProfile>>>
    export type UpdateDoctorProfileMutationBody = BodyType<DoctorProfileUpdate>
    export type UpdateDoctorProfileMutationError = ErrorType<unknown>

    /**
 * @summary Update doctor profile
 */
export const useUpdateDoctorProfile = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateDoctorProfile>>, TError,{data: BodyType<DoctorProfileUpdate>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof updateDoctorProfile>>,
        TError,
        {data: BodyType<DoctorProfileUpdate>},
        TContext
      > => {
      return useMutation(getUpdateDoctorProfileMutationOptions(options));
    }

export const getGeneratePrescriptionUrl = () => {




  return `/api/doctor/ai-prescription`
}

/**
 * @summary AI-generated prescription from symptoms and diagnosis
 */
export const generatePrescription = async (prescriptionRequest: PrescriptionRequest, options?: RequestInit): Promise<PrescriptionResponse> => {

  return customFetch<PrescriptionResponse>(getGeneratePrescriptionUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      prescriptionRequest,)
  }
);}




export const getGeneratePrescriptionMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof generatePrescription>>, TError,{data: BodyType<PrescriptionRequest>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof generatePrescription>>, TError,{data: BodyType<PrescriptionRequest>}, TContext> => {

const mutationKey = ['generatePrescription'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof generatePrescription>>, {data: BodyType<PrescriptionRequest>}> = (props) => {
          const {data} = props ?? {};

          return  generatePrescription(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type GeneratePrescriptionMutationResult = NonNullable<Awaited<ReturnType<typeof generatePrescription>>>
    export type GeneratePrescriptionMutationBody = BodyType<PrescriptionRequest>
    export type GeneratePrescriptionMutationError = ErrorType<unknown>

    /**
 * @summary AI-generated prescription from symptoms and diagnosis
 */
export const useGeneratePrescription = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof generatePrescription>>, TError,{data: BodyType<PrescriptionRequest>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof generatePrescription>>,
        TError,
        {data: BodyType<PrescriptionRequest>},
        TContext
      > => {
      return useMutation(getGeneratePrescriptionMutationOptions(options));
    }

export const getGenerateVoiceNotesUrl = () => {




  return `/api/doctor/voice-notes`
}

/**
 * @summary Generate consultation notes from voice transcript
 */
export const generateVoiceNotes = async (voiceNotesRequest: VoiceNotesRequest, options?: RequestInit): Promise<VoiceNotesResponse> => {

  return customFetch<VoiceNotesResponse>(getGenerateVoiceNotesUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      voiceNotesRequest,)
  }
);}




export const getGenerateVoiceNotesMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof generateVoiceNotes>>, TError,{data: BodyType<VoiceNotesRequest>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof generateVoiceNotes>>, TError,{data: BodyType<VoiceNotesRequest>}, TContext> => {

const mutationKey = ['generateVoiceNotes'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof generateVoiceNotes>>, {data: BodyType<VoiceNotesRequest>}> = (props) => {
          const {data} = props ?? {};

          return  generateVoiceNotes(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type GenerateVoiceNotesMutationResult = NonNullable<Awaited<ReturnType<typeof generateVoiceNotes>>>
    export type GenerateVoiceNotesMutationBody = BodyType<VoiceNotesRequest>
    export type GenerateVoiceNotesMutationError = ErrorType<unknown>

    /**
 * @summary Generate consultation notes from voice transcript
 */
export const useGenerateVoiceNotes = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof generateVoiceNotes>>, TError,{data: BodyType<VoiceNotesRequest>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof generateVoiceNotes>>,
        TError,
        {data: BodyType<VoiceNotesRequest>},
        TContext
      > => {
      return useMutation(getGenerateVoiceNotesMutationOptions(options));
    }

export const getGetEmergencyAlertsUrl = () => {




  return `/api/doctor/alerts`
}

/**
 * @summary Get emergency health alerts from patient logs
 */
export const getEmergencyAlerts = async ( options?: RequestInit): Promise<EmergencyAlert[]> => {

  return customFetch<EmergencyAlert[]>(getGetEmergencyAlertsUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetEmergencyAlertsQueryKey = () => {
    return [
    `/api/doctor/alerts`
    ] as const;
    }


export const getGetEmergencyAlertsQueryOptions = <TData = Awaited<ReturnType<typeof getEmergencyAlerts>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getEmergencyAlerts>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetEmergencyAlertsQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getEmergencyAlerts>>> = ({ signal }) => getEmergencyAlerts({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getEmergencyAlerts>>, TError, TData> & { queryKey: QueryKey }
}

export type GetEmergencyAlertsQueryResult = NonNullable<Awaited<ReturnType<typeof getEmergencyAlerts>>>
export type GetEmergencyAlertsQueryError = ErrorType<unknown>


/**
 * @summary Get emergency health alerts from patient logs
 */

export function useGetEmergencyAlerts<TData = Awaited<ReturnType<typeof getEmergencyAlerts>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getEmergencyAlerts>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetEmergencyAlertsQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getGetDoctorMessagesUrl = (patientId: number,) => {




  return `/api/doctor/messages/${patientId}`
}

/**
 * @summary Get chat messages with a specific patient
 */
export const getDoctorMessages = async (patientId: number, options?: RequestInit): Promise<DoctorChatMessage[]> => {

  return customFetch<DoctorChatMessage[]>(getGetDoctorMessagesUrl(patientId),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetDoctorMessagesQueryKey = (patientId: number,) => {
    return [
    `/api/doctor/messages/${patientId}`
    ] as const;
    }


export const getGetDoctorMessagesQueryOptions = <TData = Awaited<ReturnType<typeof getDoctorMessages>>, TError = ErrorType<unknown>>(patientId: number, options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorMessages>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetDoctorMessagesQueryKey(patientId);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getDoctorMessages>>> = ({ signal }) => getDoctorMessages(patientId, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: !!(patientId), ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getDoctorMessages>>, TError, TData> & { queryKey: QueryKey }
}

export type GetDoctorMessagesQueryResult = NonNullable<Awaited<ReturnType<typeof getDoctorMessages>>>
export type GetDoctorMessagesQueryError = ErrorType<unknown>


/**
 * @summary Get chat messages with a specific patient
 */

export function useGetDoctorMessages<TData = Awaited<ReturnType<typeof getDoctorMessages>>, TError = ErrorType<unknown>>(
 patientId: number, options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getDoctorMessages>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetDoctorMessagesQueryOptions(patientId,options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getSendDoctorMessageUrl = () => {




  return `/api/doctor/messages`
}

/**
 * @summary Send a message to a patient or doctor
 */
export const sendDoctorMessage = async (sendMessageBody: SendMessageBody, options?: RequestInit): Promise<DoctorChatMessage> => {

  return customFetch<DoctorChatMessage>(getSendDoctorMessageUrl(),
  {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(
      sendMessageBody,)
  }
);}




export const getSendDoctorMessageMutationOptions = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendDoctorMessage>>, TError,{data: BodyType<SendMessageBody>}, TContext>, request?: SecondParameter<typeof customFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof sendDoctorMessage>>, TError,{data: BodyType<SendMessageBody>}, TContext> => {

const mutationKey = ['sendDoctorMessage'];
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof sendDoctorMessage>>, {data: BodyType<SendMessageBody>}> = (props) => {
          const {data} = props ?? {};

          return  sendDoctorMessage(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SendDoctorMessageMutationResult = NonNullable<Awaited<ReturnType<typeof sendDoctorMessage>>>
    export type SendDoctorMessageMutationBody = BodyType<SendMessageBody>
    export type SendDoctorMessageMutationError = ErrorType<unknown>

    /**
 * @summary Send a message to a patient or doctor
 */
export const useSendDoctorMessage = <TError = ErrorType<unknown>,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendDoctorMessage>>, TError,{data: BodyType<SendMessageBody>}, TContext>, request?: SecondParameter<typeof customFetch>}
 ): UseMutationResult<
        Awaited<ReturnType<typeof sendDoctorMessage>>,
        TError,
        {data: BodyType<SendMessageBody>},
        TContext
      > => {
      return useMutation(getSendDoctorMessageMutationOptions(options));
    }

export const getGetUnreadMessageCountUrl = () => {




  return `/api/messages/unread-count`
}

/**
 * @summary Get count of unread messages for the current user
 */
export const getUnreadMessageCount = async ( options?: RequestInit): Promise<UnreadCountResponse> => {

  return customFetch<UnreadCountResponse>(getGetUnreadMessageCountUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getGetUnreadMessageCountQueryKey = () => {
    return [
    `/api/messages/unread-count`
    ] as const;
    }


export const getGetUnreadMessageCountQueryOptions = <TData = Awaited<ReturnType<typeof getUnreadMessageCount>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getUnreadMessageCount>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getGetUnreadMessageCountQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof getUnreadMessageCount>>> = ({ signal }) => getUnreadMessageCount({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof getUnreadMessageCount>>, TError, TData> & { queryKey: QueryKey }
}

export type GetUnreadMessageCountQueryResult = NonNullable<Awaited<ReturnType<typeof getUnreadMessageCount>>>
export type GetUnreadMessageCountQueryError = ErrorType<unknown>


/**
 * @summary Get count of unread messages for the current user
 */

export function useGetUnreadMessageCount<TData = Awaited<ReturnType<typeof getUnreadMessageCount>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof getUnreadMessageCount>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getGetUnreadMessageCountQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







export const getDownloadReportUrl = () => {




  return `/api/reports/download`
}

/**
 * @summary Download patient health report as JSON
 */
export const downloadReport = async ( options?: RequestInit): Promise<HealthReport> => {

  return customFetch<HealthReport>(getDownloadReportUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getDownloadReportQueryKey = () => {
    return [
    `/api/reports/download`
    ] as const;
    }


export const getDownloadReportQueryOptions = <TData = Awaited<ReturnType<typeof downloadReport>>, TError = ErrorType<unknown>>( options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof downloadReport>>, TError, TData>, request?: SecondParameter<typeof customFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getDownloadReportQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof downloadReport>>> = ({ signal }) => downloadReport({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof downloadReport>>, TError, TData> & { queryKey: QueryKey }
}

export type DownloadReportQueryResult = NonNullable<Awaited<ReturnType<typeof downloadReport>>>
export type DownloadReportQueryError = ErrorType<unknown>


/**
 * @summary Download patient health report as JSON
 */

export function useDownloadReport<TData = Awaited<ReturnType<typeof downloadReport>>, TError = ErrorType<unknown>>(
  options?: { query?:UseQueryOptions<Awaited<ReturnType<typeof downloadReport>>, TError, TData>, request?: SecondParameter<typeof customFetch>}

 ):  UseQueryResult<TData, TError> & { queryKey: QueryKey } {

  const queryOptions = getDownloadReportQueryOptions(options)

  const query = useQuery(queryOptions) as  UseQueryResult<TData, TError> & { queryKey: QueryKey };

  return { ...query, queryKey: queryOptions.queryKey };
}







