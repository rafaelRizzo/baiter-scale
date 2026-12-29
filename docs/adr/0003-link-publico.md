# Escala pública por endereço secreto

A equipe precisa ver a escala sem entrar. O endereço leva um código aleatório (UUID v4) guardado no banco; o administrador pode trocá-lo, o que invalida o anterior. A página é viva, não um arquivo gerado, para nunca ficar desatualizada.

Ela mostra nomes, fotos, cores, datas, tipo do dia, folgas fixas, nomes dos feriados, os horários parciais de trabalho (inclusive de datas passadas) e, de hoje em diante, quem tira folga do banco e os horários parciais de folga (sem saldo nem motivo). Saldos e observações ficam de fora, porque as observações trazem motivos pessoais. O nome do feriado vem da lista sincronizada, nunca da observação.

Quem tiver o endereço vê a página, e o endereço fica registrado no log do servidor. Para um dado mais sensível isso não serviria.
