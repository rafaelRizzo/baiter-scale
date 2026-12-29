// Erro de domínio com o status da resposta. Arquivo próprio, sem logger nem env, para o processo que lê documentos usar.
export class AppError extends Error {
    constructor(
        message: string,
        public statusCode = 400,
        // erro original de quem foi embrulhado (rede, storage, ERP): só vai para o log, nunca para a resposta.
        options?: ErrorOptions,
    ) {
        super(message, options)
    }
}
