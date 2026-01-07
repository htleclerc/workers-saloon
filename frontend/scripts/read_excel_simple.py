#!/usr/bin/env python3
"""
Script simplifié pour lire le fichier Excel et extraire les informations importantes
"""
import sys
import os

try:
    import pandas as pd
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "pandas", "openpyxl", "--quiet"])
    import pandas as pd

def read_excel_simple(file_path):
    """Lit un fichier Excel et affiche un résumé de chaque feuille"""
    try:
        excel_file = pd.ExcelFile(file_path)
        
        print(f"Fichier: {os.path.basename(file_path)}")
        print(f"Nombre de feuilles: {len(excel_file.sheet_names)}")
        print("=" * 100)
        
        for idx, sheet_name in enumerate(excel_file.sheet_names, 1):
            print(f"\n{'=' * 100}")
            print(f"FEUILLE {idx}/{len(excel_file.sheet_names)}: {sheet_name}")
            print(f"{'=' * 100}\n")
            
            # Lire la feuille
            df = pd.read_excel(file_path, sheet_name=sheet_name, header=None)
            
            print(f"Dimensions: {df.shape[0]} lignes x {df.shape[1]} colonnes\n")
            
            # Afficher les premières lignes significatives (non vides)
            print("Premières lignes (premières 20 lignes non vides):")
            print("-" * 100)
            
            # Filtrer les lignes qui ne sont pas toutes NaN
            non_empty_rows = df[df.notna().any(axis=1)]
            
            for i, row in non_empty_rows.head(20).iterrows():
                row_data = [str(val) if pd.notna(val) else "" for val in row.values[:15]]  # Limiter à 15 colonnes
                row_str = " | ".join(row_data)
                if row_str.strip() and not all(x == "" or x == "nan" for x in row_data):
                    print(f"Ligne {i}: {row_str}")
            
            print("\n")
            
    except Exception as e:
        print(f"Erreur: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    excel_path = os.path.join(os.path.dirname(__file__), "..", "docs", "Adorable braids Salon_1  2 -2025.xlsx")
    
    if not os.path.exists(excel_path):
        print(f"Fichier non trouvé: {excel_path}")
        sys.exit(1)
    
    read_excel_simple(excel_path)

