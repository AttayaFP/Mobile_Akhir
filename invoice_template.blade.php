<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Faktur #{{ $p->no_nota }}</title>
    <style>
        body { 
            font-family: 'Helvetica', 'Arial', sans-serif; 
            color: #333; 
            line-height: 1.5; 
            margin: 0;
            padding: 0;
        }
        .invoice-box { 
            max-width: 800px; 
            margin: auto; 
            padding: 30px; 
        }
        
        /* Menggunakan Table untuk layout karena DomPDF lebih stabil dengan table */
        .header-table { 
            width: 100%; 
            border-bottom: 3px solid #f06292; 
            padding-bottom: 20px; 
            margin-bottom: 30px; 
        }
        .logo-cell { 
            vertical-align: middle; 
        }
        .title-cell { 
            text-align: right; 
            vertical-align: middle; 
        }
        .title-cell h1 { 
            margin: 0; 
            color: #f06292; 
            font-size: 32px; 
            font-weight: 900; 
            letter-spacing: 2px;
        }
        
        .info-table { 
            width: 100%; 
            margin-bottom: 40px; 
        }
        .info-col { 
            width: 50%; 
            vertical-align: top;
        }
        .info-label { 
            margin: 0 0 5px 0; 
            color: #888; 
            text-transform: uppercase; 
            font-size: 10px; 
            letter-spacing: 1px; 
            font-weight: bold;
        }
        .info-value { 
            margin: 0; 
            font-weight: bold; 
            font-size: 15px; 
            color: #222;
        }
        
        table.items-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-bottom: 30px; 
        }
        table.items-table th { 
            background: #f8f9fa; 
            color: #555; 
            text-align: left; 
            padding: 15px 12px; 
            border-bottom: 2px solid #eee; 
            font-size: 11px; 
            text-transform: uppercase; 
            letter-spacing: 1px;
        }
        table.items-table td { 
            padding: 15px 12px; 
            border-bottom: 1px solid #f1f1f1; 
            font-size: 13px; 
        }
        
        .total-section { 
            width: 100%;
            margin-top: 20px;
        }
        .total-table {
            width: 280px;
            float: right;
        }
        .total-row td {
            padding: 5px 0;
        }
        .total-label { 
            text-align: right; 
            padding-right: 25px; 
            color: #777; 
            font-size: 12px; 
        }
        .total-value { 
            text-align: right; 
            font-weight: bold; 
            font-size: 14px; 
            width: 120px;
        }
        .grand-total { 
            color: #f06292; 
            font-size: 18px !important;
        }
        .grand-total-line {
            border-top: 2px solid #f06292;
            padding-top: 10px;
            margin-top: 10px;
        }
        
        .footer { 
            text-align: center; 
            margin-top: 80px; 
            color: #aaa; 
            font-size: 11px;
            clear: both;
        }
        
        .badge { 
            display: inline-block; 
            padding: 5px 12px; 
            border-radius: 20px; 
            font-size: 10px; 
            font-weight: bold; 
            text-transform: uppercase; 
        }
        .badge-lunas { background: #e8f5e9; color: #2e7d32; }
        .badge-dp { background: #fff3e0; color: #ef6c00; }
        .badge-pending { background: #ffebee; color: #c62828; }
    </style>
</head>
<body>
    <div class="invoice-box">
        <!-- Header -->
        <table class="header-table">
            <tr>
                <td class="logo-cell">
                    <span style="font-size: 28px; font-weight: 1000; color: #333;">DIGIPRIN<span style="color: #f06292;">.BIZ</span></span>
                </td>
                <td class="title-cell">
                    <h1>FAKTUR</h1>
                    <p style="margin: 0; font-size: 13px; color: #888; font-weight: bold;">#{{ $p->no_nota }}</p>
                </td>
            </tr>
        </table>

        <!-- Info Section -->
        <table class="info-table">
            <tr>
                <td class="info-col">
                    <div class="info-label">Pelanggan</div>
                    <div class="info-value">{{ $p->pelanggan->nama_lengkap ?? 'Guest' }}</div>
                    <div style="font-size: 12px; color: #666; margin-top: 3px;">{{ $p->pelanggan->no_telepon ?? '-' }}</div>
                </td>
                <td class="info-col" style="text-align: right;">
                    <div class="info-label">Tanggal Pesan</div>
                    <div class="info-value">{{ $p->tanggal_pesan ? $p->tanggal_pesan->format('d F Y') : date('d F Y') }}</div>
                    <div style="margin-top: 10px;">
                        @if(($p->status_pembayaran ?? '') == 'Lunas')
                            <span class="badge badge-lunas">Status: Lunas</span>
                        @elseif(($p->status_pembayaran ?? '') == 'DP')
                            <span class="badge badge-dp">Status: DP Payment</span>
                        @else
                            <span class="badge badge-pending">Status: Belum Lunas</span>
                        @endif
                    </div>
                </td>
            </tr>
        </table>

        <!-- Items Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th>Deskripsi Layanan</th>
                    <th style="text-align: center;">Jumlah</th>
                    <th style="text-align: right;">Harga Satuan</th>
                    <th style="text-align: right;">Subtotal</th>
                </tr>
            </thead>
            <tbody>
                @php $totalSemua = 0; @endphp
                @foreach($items as $item)
                    @php 
                        $hargaSatuan = $item->layanan->harga_per_satuan ?? $item->harga_satuan ?? 0;
                        $sub = $hargaSatuan * $item->jumlah;
                        $totalSemua += $sub;
                    @endphp
                    <tr>
                        <td>
                            <div style="font-weight: bold; color: #222;">{{ $item->layanan->nama_layanan ?? 'Unknown' }}</div>
                            @if($item->keterangan)
                                <div style="font-size: 11px; color: #888; margin-top: 2px;">Ket: {{ $item->keterangan }}</div>
                            @endif
                        </td>
                        <td style="text-align: center;">{{ $item->jumlah }}</td>
                        <td style="text-align: right;">Rp {{ number_format($hargaSatuan, 0, ',', '.') }}</td>
                        <td style="text-align: right; font-weight: bold;">Rp {{ number_format($sub, 0, ',', '.') }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <!-- Totals -->
        <div class="total-section">
            <table class="total-table">
                <tr class="total-row">
                    <td class="total-label">Total Harga</td>
                    <td class="total-value">Rp {{ number_format($totalSemua, 0, ',', '.') }}</td>
                </tr>
                <tr class="total-row">
                    <td class="total-label">Uang Muka / DP</td>
                    <td class="total-value">Rp {{ number_format($p->uang_muka ?? 0, 0, ',', '.') }}</td>
                </tr>
                <tr class="total-row grand-total-line">
                    <td class="total-label grand-total" style="font-weight: bold;">Sisa Tagihan</td>
                    <td class="total-value grand-total">Rp {{ number_format($totalSemua - ($p->uang_muka ?? 0), 0, ',', '.') }}</td>
                </tr>
            </table>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p style="font-weight: bold; color: #777; margin-bottom: 5px;">Terima kasih telah melakukan pemesanan di DIGIPRIN.BIZ</p>
            <p>Dokumen ini diterbitkan secara otomatis oleh sistem aplikasi.</p>
        </div>
    </div>
</body>
</html>
